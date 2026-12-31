"""A tiny llama-server stand-in for Hugging Face models that llama.cpp and Ollama can't load
(safetensors with custom remote code, like SenseNova-Loop-9B).

lilith starts it the same way it starts llama-server (see llama.json "cmd") and talks to it
through the same endpoints: GET /health, GET /slots, POST /v1/chat/completions (streamed SSE
or plain JSON). It loads the model in 4-bit by default so a 9B model fits a 12 GB GPU.

  python hf-server.py -m C:\\path\\to\\model --port 8091 -c 8192 [--bits 4|8|16]

Unknown llama-server flags (-ngl, --jinja, ...) are accepted and ignored.
"""
import argparse
import asyncio
import json
import re
import sys
import threading
import time
import uuid

p = argparse.ArgumentParser()
p.add_argument('-m', '--model', required=True)
p.add_argument('--host', default='127.0.0.1')
p.add_argument('--port', type=int, default=8091)
p.add_argument('-c', '--ctx', type=int, default=8192)
p.add_argument('--bits', choices=['4', '8', '16'], default='4')
A, _ignored = p.parse_known_args()

import torch  # noqa: E402  (after argparse so --help is instant)
import uvicorn  # noqa: E402
from fastapi import FastAPI, Request  # noqa: E402
from fastapi.responses import JSONResponse, StreamingResponse  # noqa: E402
from transformers import (AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig,  # noqa: E402
                          StoppingCriteria, StoppingCriteriaList, TextIteratorStreamer)


def log(*a):
    print(*a, file=sys.stderr, flush=True)


t0 = time.time()
log(f'loading {A.model} ({A.bits}-bit)')
quant = None
if A.bits == '4':
    quant = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type='nf4', bnb_4bit_use_double_quant=True,
                               bnb_4bit_compute_dtype=torch.bfloat16,
                               llm_int8_skip_modules=['lm_head', 'in_proj_a', 'in_proj_b'])
elif A.bits == '8':
    quant = BitsAndBytesConfig(load_in_8bit=True, llm_int8_skip_modules=['lm_head', 'in_proj_a', 'in_proj_b'])
tok = AutoTokenizer.from_pretrained(A.model, trust_remote_code=True)
model = AutoModelForCausalLM.from_pretrained(A.model, trust_remote_code=True, dtype=torch.bfloat16,
                                             quantization_config=quant, device_map={'': 0}).eval()
GEN = model.generation_config


def patch_sinkhorn(mod):
    """SenseNova Loop's mHC router runs a 20-step Sinkhorn on a 2x2 matrix in every looped layer.
    In eager PyTorch that's ~800 tiny kernels per call (logsumexp alone is ~10), which buries a
    Windows GPU in launch overhead. For 2 streams, logsumexp over 2 values == logaddexp (1 kernel),
    same result to float rounding; decode-sized calls are also captured once as a CUDA graph."""
    orig = getattr(mod, 'sinkhorn', None)
    if orig is None:
        return False

    def eager(logits, iterations):
        L = logits.float()
        for _ in range(iterations):
            L = L - torch.logaddexp(L[..., :, :1], L[..., :, 1:])
            L = L - torch.logaddexp(L[..., :1, :], L[..., 1:, :])
        return L.exp()

    graphs = {}

    def fast(logits, iterations):
        if logits.shape[-2:] != (2, 2):
            return orig(logits, iterations)
        if not logits.is_cuda or logits.numel() > 64 or torch.cuda.is_current_stream_capturing():
            return eager(logits, iterations)
        key = (tuple(logits.shape), logits.dtype, logits.device, iterations)
        g = graphs.get(key)
        if g is None:
            static_in = logits.detach().clone()
            s = torch.cuda.Stream()
            s.wait_stream(torch.cuda.current_stream())
            with torch.cuda.stream(s):  # warm up off the main stream, as torch.cuda.graph requires
                eager(static_in, iterations)
            torch.cuda.current_stream().wait_stream(s)
            graph = torch.cuda.CUDAGraph()
            with torch.cuda.graph(graph):
                static_out = eager(static_in, iterations)
            g = graphs[key] = (graph, static_in, static_out)
        graph, static_in, static_out = g
        static_in.copy_(logits)
        graph.replay()
        return static_out.clone()

    mod.sinkhorn = fast
    return True


if patch_sinkhorn(sys.modules[type(model).__module__]):
    log('patched mHC sinkhorn (logaddexp + CUDA graph)')
log(f'loaded in {time.time() - t0:.0f}s · {torch.cuda.memory_allocated() / 2**30:.1f} GiB VRAM')

app = FastAPI()
lock = asyncio.Lock()
busy = False


@app.get('/health')
def health():
    return {'status': 'ok'}


@app.get('/slots')
def slots():
    return [{'id': 0, 'is_processing': busy}]


@app.get('/v1/models')
def models():
    return {'object': 'list', 'data': [{'id': A.model, 'object': 'model'}]}


class Stop(StoppingCriteria):
    def __init__(self):
        self.ev = threading.Event()

    def __call__(self, *a, **k):
        return self.ev.is_set()


def to_template(messages):
    """OpenAI messages -> what the chat template expects (tool call arguments as dicts)."""
    out = []
    for m in messages:
        m = {k: v for k, v in m.items() if k != 'images'}
        if m.get('content') is None:
            m['content'] = ''
        if isinstance(m['content'], list):  # [{type:text,text:...}] parts
            m['content'] = ''.join(x.get('text', '') for x in m['content'] if isinstance(x, dict))
        if m.get('tool_calls'):
            calls = []
            for tc in m['tool_calls']:
                f = dict(tc.get('function') or {})
                if isinstance(f.get('arguments'), str):
                    try:
                        f['arguments'] = json.loads(f['arguments'] or '{}')
                    except ValueError:
                        f['arguments'] = {'input': f['arguments']}
                calls.append({**tc, 'function': f})
            m['tool_calls'] = calls
        out.append(m)
    return out


def arg_value(s):
    s = s.strip()
    if re.fullmatch(r'-?\d+(\.\d+)?|true|false|null|[\[{].*[\]}]', s, re.S):
        try:
            return json.loads(s)
        except ValueError:
            pass
    return s


def parse_tool_calls(text):
    """<tool_call><function=name><parameter=k>v</parameter></function></tool_call> (or JSON inside)."""
    calls = []
    for body in re.findall(r'<tool_call>([\s\S]*?)(?:</tool_call>|$)', text):
        fx = re.search(r'<function=([\w.-]+)>([\s\S]*?)(?:</function>|$)', body)
        if fx:
            args = {k: arg_value(v) for k, v in re.findall(
                r'<parameter=([\w.-]+)>\s*([\s\S]*?)\s*(?:</parameter>|(?=<parameter=)|$)', fx.group(2))}
            calls.append((fx.group(1), args))
            continue
        try:
            j = json.loads(body.strip())
            args = j.get('arguments', j.get('parameters', {}))
            calls.append((j['name'], json.loads(args) if isinstance(args, str) else args))
        except (ValueError, KeyError, TypeError):
            pass
    return [{'index': i, 'id': f'call_{uuid.uuid4().hex[:12]}', 'type': 'function',
             'function': {'name': n, 'arguments': json.dumps(a, ensure_ascii=False)}} for i, (n, a) in enumerate(calls)]


def held(s, tag):
    """How many trailing chars of s could be the start of tag (don't emit those yet)."""
    for n in range(min(len(tag) - 1, len(s)), 0, -1):
        if tag.startswith(s[-n:]):
            return n
    return 0


class Splitter:
    """Splits generated text into reasoning / visible content / tool-call text as it streams."""

    def __init__(self, thinking):
        self.full, self.thinking = '', thinking
        self.sent_r = self.sent_c = 0

    def parts(self, final=False):
        text = self.full
        if self.thinking:
            if '</think>' in text:
                r, c = text.split('</think>', 1)
            else:
                r, c = text, None
        else:
            r, c = '', text
        r = r.replace('<think>', '').lstrip('\n')
        if c is not None:
            c = c.lstrip('\n')
            c = c.split('<tool_call>', 1)[0] if '<tool_call>' in c else c[:len(c) - (0 if final else held(c, '<tool_call>'))]
        elif not final:
            r = r[:len(r) - held(r, '</think>')]
        return r, c or ''

    def feed(self, piece, final=False):
        self.full += piece
        r, c = self.parts(final)
        dr, dc = r[self.sent_r:], c[self.sent_c:]
        self.sent_r, self.sent_c = max(self.sent_r, len(r)), max(self.sent_c, len(c))
        return dr, dc


def prepare(body):
    kw = body.get('chat_template_kwargs') or {}
    think = kw.get('enable_thinking', True)
    prompt = tok.apply_chat_template(to_template(body.get('messages') or []), tools=body.get('tools') or None,
                                     tokenize=False, add_generation_prompt=True, enable_thinking=think)
    ids = tok(prompt, return_tensors='pt').input_ids
    n = ids.shape[1]
    if n >= A.ctx:
        raise ValueError(f'the prompt is {n} tokens but the context window is {A.ctx}; shorten it or start the server with a bigger -c')
    ids = ids.to(model.device)
    room = A.ctx - n
    max_new = min(int(body.get('max_tokens') or body.get('n_predict') or room), room)
    temp = body.get('temperature', GEN.temperature if GEN.temperature is not None else 1.0)
    gen = dict(input_ids=ids, attention_mask=torch.ones_like(ids), max_new_tokens=max_new, use_cache=True,
               eos_token_id=GEN.eos_token_id, pad_token_id=tok.pad_token_id)
    if temp and temp > 0:
        gen.update(do_sample=True, temperature=float(temp), top_p=float(body.get('top_p', GEN.top_p or 1.0)))
        if body.get('top_k'):
            gen['top_k'] = int(body['top_k'])
    else:
        gen.update(do_sample=False, temperature=None, top_p=None, top_k=None)
    if body.get('repeat_penalty') and body['repeat_penalty'] != 1:
        gen['repetition_penalty'] = float(body['repeat_penalty'])
    return gen, n, prompt.rstrip().endswith('<think>')


def run(gen):
    """Start generation in a thread; returns (streamer, stop, thread)."""
    streamer = TextIteratorStreamer(tok, skip_prompt=True, skip_special_tokens=True, timeout=600)
    stop = Stop()
    err = []

    def go():
        try:
            with torch.inference_mode():
                model.generate(**gen, streamer=streamer, stopping_criteria=StoppingCriteriaList([stop]))
        except Exception as e:  # surface it to the client instead of hanging
            err.append(e)
            log(f'error: generate failed: {e!r}')
            streamer.on_finalized_text('', stream_end=True)

    th = threading.Thread(target=go, daemon=True)
    th.start()
    return streamer, stop, th, err


def chunk(cid, delta, finish=None, **extra):
    return 'data: ' + json.dumps({'id': cid, 'object': 'chat.completion.chunk', 'created': int(time.time()),
                                  'model': 'hf', 'choices': [{'index': 0, 'delta': delta, 'finish_reason': finish}],
                                  **extra}, ensure_ascii=False) + '\n\n'


@app.post('/v1/chat/completions')
async def chat(req: Request):
    body = await req.json()
    try:
        gen, n_prompt, thinking = prepare(body)
    except Exception as e:
        return JSONResponse({'error': {'message': f'bad request: {e}'}}, status_code=400)
    has_tools = bool(body.get('tools'))

    async def produce(emit):
        global busy
        async with lock:
            busy = True
            t = time.time()
            streamer, stop, th, err = run(gen)
            sp = Splitter(thinking)
            it = iter(streamer)
            try:
                while True:
                    piece = await asyncio.to_thread(next, it, None)
                    if piece is None:
                        break
                    dr, dc = sp.feed(piece)
                    if dr or dc:
                        await emit(dr, dc, None)
                    if emit.disconnected and await req.is_disconnected():
                        break
                dr, dc = sp.feed('', final=True)
                if dr or dc:
                    await emit(dr, dc, None)
                if err:
                    raise err[0]
                calls = parse_tool_calls(sp.full.split('</think>')[-1]) if has_tools else []
                n_out = len(tok(sp.full, add_special_tokens=False).input_ids)
                ms = (time.time() - t) * 1000
                await emit(None, None, {'calls': calls, 'n_out': n_out, 'ms': ms, 'parts': sp.parts(final=True)})
            finally:
                stop.ev.set()
                await asyncio.to_thread(th.join, 30)
                busy = False

    cid = f'chatcmpl-{uuid.uuid4().hex[:16]}'
    if not body.get('stream'):
        result = {}

        async def collect(dr, dc, end):
            if end:
                result.update(end)
        collect.disconnected = False
        try:
            await produce(collect)
        except Exception as e:
            return JSONResponse({'error': {'message': str(e)}}, status_code=500)
        r, c = result['parts']
        msg = {'role': 'assistant', 'content': c}
        if r:
            msg['reasoning_content'] = r
        if result['calls']:
            msg['tool_calls'] = [{k: v for k, v in x.items() if k != 'index'} for x in result['calls']]
        return {'id': cid, 'object': 'chat.completion', 'created': int(time.time()), 'model': 'hf',
                'choices': [{'index': 0, 'message': msg, 'finish_reason': 'tool_calls' if result['calls'] else 'stop'}],
                'usage': {'prompt_tokens': n_prompt, 'completion_tokens': result['n_out'],
                          'total_tokens': n_prompt + result['n_out']}}

    async def sse():
        q = asyncio.Queue()

        async def emit(dr, dc, end):
            await q.put((dr, dc, end))
        emit.disconnected = True
        task = asyncio.create_task(produce(emit))
        task.add_done_callback(lambda _t: q.put_nowait(None))
        yield chunk(cid, {'role': 'assistant', 'content': ''})
        try:
            while True:
                item = await q.get()
                if item is None:
                    break
                dr, dc, end = item
                if end is None:
                    d = {}
                    if dr:
                        d['reasoning_content'] = dr
                    if dc:
                        d['content'] = dc
                    yield chunk(cid, d)
                    continue
                if end['calls']:
                    yield chunk(cid, {'tool_calls': end['calls']})
                yield chunk(cid, {}, 'tool_calls' if end['calls'] else 'stop',
                            usage={'prompt_tokens': n_prompt, 'completion_tokens': end['n_out'],
                                   'total_tokens': n_prompt + end['n_out']},
                            timings={'prompt_n': n_prompt, 'cache_n': 0, 'predicted_n': end['n_out'],
                                     'predicted_ms': end['ms']})
            if task.done() and not task.cancelled() and task.exception():
                e = task.exception()
                yield 'data: ' + json.dumps({'error': {'message': str(e)}}) + '\n\n'
            yield 'data: [DONE]\n\n'
        finally:
            if not task.done():
                task.cancel()

    return StreamingResponse(sse(), media_type='text/event-stream')


if __name__ == '__main__':
    uvicorn.run(app, host=A.host, port=A.port, log_level='warning')
