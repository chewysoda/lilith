# Coding terms

112 terms: 14 core entries that the translator already uses, plus 98 more collected from the glossaries listed at the end.

> **Every entry here is unchecked.** Plain meanings are short paraphrases of the source, not quotes. Open the source link before relying on one.

The core entries have the full format: plain meaning, when to use it and when not, what it gets confused with, and the messy phrases people type. The extra terms have the term, a plain meaning, any close twin that appears in the same list, and the source. Use-when notes and messy phrases for those are still to be written.

## Core entries (in the translator)

### Idempotent
- **Plain meaning:** Doing it twice has the same effect as doing it once, so retries are safe.
- **Use when:** You worry that a retried request could create duplicates or double charges.
- **Not when:** You mean storing results to reuse them (that is caching or memoization).
- **Messy phrases:** idempotency, safe to retry, same result if called twice, repeatable request, retry without side effects, no double charge on retry
- **Source:** [Idempotent (MDN Glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Idempotent)

### Pagination
- **Plain meaning:** Get data in chunks, one page at a time, instead of all at once.
- **Use when:** An API returns too much data at once, or you need next and previous pages.
- **Not when:** You have all the data but drawing it is slow (that is virtualization).
- **Often confused with List virtualization:** Pagination splits data per request; virtualization renders only visible rows of data already loaded.
- **Messy phrases:** paginate, paging, load in pages, page through results, limit and offset, cursor pagination, next page of results
- **Source:** [API Pagination (Gusto Engineering)](https://embedded.gusto.com/blog/api-pagination/)

### Asynchronous
- **Plain meaning:** Start a task and carry on with other work instead of waiting for it to finish.
- **Use when:** You are waiting on the network, disk or a timer and do not want to stop everything.
- **Not when:** The work itself is heavy computation that needs another thread (that is a web worker).
- **Messy phrases:** async, async await, non-blocking, dont wait for it, run alongside, promise based, without stopping to wait
- **Source:** [Asynchronous (MDN Glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Asynchronous)

### Deadlock
- **Plain meaning:** Two or more parts each wait for the other, so none of them can ever continue.
- **Use when:** The program hangs forever with tasks waiting on each other.
- **Not when:** The program runs but gives inconsistent results depending on timing (that is a race condition).
- **Often confused with Race condition:** A deadlock is everything stuck waiting; a race condition is a result that depends on timing.
- **Messy phrases:** deadlocked, dead lock, everything hangs waiting, stuck waiting on each other, two locks waiting forever, threads stuck
- **Source:** [Deadlock (Wikipedia)](https://en.wikipedia.org/wiki/Deadlock_(computer_science))

### Main thread
- **Plain meaning:** The one thread that handles clicks and drawing the screen; if it is busy, the app freezes.
- **Use when:** The interface freezes or stutters while some work runs.
- **Not when:** You mean moving the work somewhere else (that is a web worker) or two tasks clashing over the same data (race condition).
- **Often confused with Web worker:** The main thread is where UI work runs; a web worker is a separate thread you move heavy work to.
- **Messy phrases:** ui thread, blocking the main thread, page freezes while it works, ui freezes, app hangs during work, long task blocks the page
- **Source:** [Thread (MDN Glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Thread)

### Race condition
- **Plain meaning:** A bug where the result depends on which of two things finishes first.
- **Use when:** A bug appears only sometimes, depending on timing.
- **Not when:** Everything stops and waits forever (that is a deadlock).
- **Often confused with Deadlock:** A race condition gives wrong or random results from timing; a deadlock makes tasks wait on each other forever.
- **Messy phrases:** race, data race, timing bug, works sometimes fails sometimes, depends on which finishes first, random wrong result, flaky because of timing
- **Source:** [Python glossary (docs.python.org)](https://docs.python.org/3/glossary.html)

### Web worker
- **Plain meaning:** A separate background thread in the browser for heavy work, so the page stays responsive.
- **Use when:** Heavy computation makes the page freeze and you want it in the background.
- **Not when:** The work is waiting on the network or disk rather than computing (async is usually enough).
- **Often confused with Asynchronous:** A web worker runs code on another thread; async code still runs on the same thread but does not wait.
- **Messy phrases:** web workers, worker thread, background thread in the browser, run it off the main thread, offload heavy work, move work to a worker
- **Source:** [Thread (MDN Glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Thread)

### Cache
- **Plain meaning:** Keep a copy of a response so it does not have to be fetched again.
- **Use when:** The same data is fetched over and over from the network.
- **Not when:** You mean remembering the results of a function for the same inputs inside your code (that is memoization).
- **Often confused with Memoization:** A cache stores fetched responses; memoization stores a function's results for the same inputs.
- **Messy phrases:** caching, cached, http cache, store responses for reuse, dont refetch every time, keep a copy to reuse
- **Source:** [Cache (MDN Glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Cache)

### Debounce
- **Plain meaning:** Wait until a burst of events stops, then run the action once.
- **Use when:** You want something like search-as-you-type to run once after the user pauses.
- **Not when:** You want it to keep running during activity but at most every so often (that is throttle).
- **Often confused with Throttle:** Debounce waits for activity to stop and runs once; throttle runs at a fixed maximum rate while activity continues.
- **Messy phrases:** debouncing, debounced, wait until typing stops, only run after they stop, run once after a pause, dont fire on every keystroke
- **Source:** [Debounce (MDN Glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Debounce)

### Lazy loading
- **Plain meaning:** Do not load something until it is actually needed.
- **Use when:** The first load is slow because it loads things the user may never see.
- **Not when:** You mean splitting a long list of data into pages from the server (pagination) or drawing only visible rows (virtualization).
- **Often confused with Pagination:** Lazy loading delays loading a resource until needed; pagination splits data into pages per request.
- **Messy phrases:** lazy load, lazy-load, load on demand, load only when needed, defer loading, load images when they scroll into view
- **Source:** [Lazy loading (MDN Glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Lazy_load)

### List virtualization
- **Plain meaning:** Only draw the rows that are on screen, so a huge list stays fast.
- **Use when:** A list with thousands of rows makes the page slow or janky.
- **Not when:** You want fewer items fetched from the server at once (pagination) or to delay loading assets (lazy loading).
- **Often confused with Pagination:** Virtualization still has all the data but draws only visible rows; pagination fetches the data in pages.
- **Messy phrases:** virtualization, virtualized list, windowing, react-window, only render visible rows, huge list is slow to scroll, render what is on screen
- **Source:** [Virtualize large lists with react-window (web.dev)](https://web.dev/articles/virtualize-long-lists-react-window)

### Memoization
- **Plain meaning:** Remember what a function returned for some inputs, and reuse it next time instead of recalculating.
- **Use when:** The same expensive calculation runs again and again with the same inputs.
- **Not when:** You mean keeping network responses (that is an HTTP cache) or the function has side effects.
- **Often confused with Cache:** Memoization reuses a function's past results by input; a cache keeps copies of fetched resources.
- **Messy phrases:** memoize, memoized, remember function results, dont recompute the same thing, usememo, cache the result of a function
- **Source:** [Memoization (Wikipedia)](https://en.wikipedia.org/wiki/Memoization)

### Throttle
- **Plain meaning:** Let an action run at most once every so often, even if it is triggered constantly.
- **Use when:** You want steady updates during continuous activity, like scrolling, but fewer of them.
- **Not when:** You want one run after activity stops (that is debounce).
- **Often confused with Debounce:** Throttle keeps running at a capped rate during activity; debounce waits until it stops.
- **Messy phrases:** throttling, throttled, rate limit the handler, run at most every, limit how often it runs, fire at most once per
- **Source:** [Throttle (MDN Glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Throttle)

### Memory leak
- **Plain meaning:** The program keeps holding memory it no longer needs, so its memory use grows over time.
- **Use when:** Memory use climbs the longer the app runs.
- **Not when:** The app is slow from the start because of heavy work (look at the main thread or caching instead).
- **Messy phrases:** leaking memory, memory keeps growing, ram usage keeps going up, app gets slower over time, not freeing memory, out of memory after a while
- **Source:** [Memory leak (Wikipedia)](https://en.wikipedia.org/wiki/Memory_leak)

## More terms, by subtopic

### Basics and data

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Algorithm | A clear, step-by-step way to solve a type of problem. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Data structure | A way of organising data so it can be found and changed efficiently. | Data type | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Data type | What kind of value something is, telling the language how it will be used. | Data structure | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Abstract data type | A data type defined by what you can do with it, not how it's stored. | Data structure | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Array | A collection of items found by their position number. | Associative array | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Associative array | A collection of unique key and value pairs. | Array; Hash table | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Hash function | Turns data of any size into a fixed-size value, used for fast lookup. | Encryption | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Hash table | A key-value store that uses a hash function to find where each key lives. | Associative array | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Heap | A tree where every parent is ordered relative to its children. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Binary tree | A tree where each node has at most two children. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Boolean | A value that is only true or false. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Integer | A whole-number value. | Floating-point arithmetic | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Floating-point arithmetic | Maths on approximate real numbers, trading range against precision. | Integer | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Collection | A group of items handled together. | Container | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Container | A class or structure that holds other objects with rules for access. | Collection | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Concatenation | Joining strings end to end. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Identifier | A name for a variable, function, type or similar. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Declaration | Telling the language that a named thing exists and what it is. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Expression | Code that evaluates to a value. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Conditional | Code that does different things depending on whether a condition is true. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Control flow | The order in which a program's statements run. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Global variable | A variable visible everywhere in the program. | Scope | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Immutable | A value that can't be changed after it's created. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Immutable) |
| Deep copy | A copy that shares nothing with the original, so changing one never changes the other. | Shallow copy | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Deep_copy) |
| Serialization | Turning an object into a format that can be stored or sent, like a string. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Serialization) |
| Type coercion | The language converting a value to another type automatically. | Type conversion | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Type_coercion) |
| Static typing | Types are checked when the code is compiled rather than while it runs. | Dynamic typing | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Static_typing) |

### Functions, scope and program design

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Abstraction | Hiding details that don't matter so you can focus on what does. | Encapsulation | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Callback | A function passed to other code to be run later. | Promise | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Closure | A function bundled with the variables around it where it was created. | Scope | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Closure) |
| Scope | The part of the code where a name is visible and usable. | Closure | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Scope) |
| Hoisting | Declarations seem to move to the top of their scope before code runs. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Hoisting) |
| Recursion | A function that calls itself until it reaches a stopping case. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Recursion) |
| Class | A template for creating objects with starting state and behaviour. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Inheritance | A class reuses and extends another class's behaviour. | Polymorphism | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Encapsulation | Keeping data and the code that works on it together, hiding the inside. | Abstraction | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Encapsulation) |
| Polymorphism | Different types can be used through the same interface. | Inheritance | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Polymorphism) |
| Modularity | Building a system from separate, swappable parts. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Modularity) |
| State machine | A system that is in one of a set number of states and moves between them on events. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/State_machine) |
| Functional programming | Programming with pure functions and without changing state. | Imperative programming | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Imperative programming | Programming with statements that change the program's state step by step. | Functional programming | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Event | Something that happens that the software notices, often at an unpredictable time. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Event-driven programming | The program's flow is decided by events like clicks or messages. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Exception handling | Responding to unusual conditions that break normal flow. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Assertion | A statement in code that something must be true at that point. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Code library | A collection of ready-made code and resources you can reuse. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Handle | An abstract reference to a resource. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |

### Async and concurrency

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Concurrency | Parts of a program can run out of order or overlapping without changing the result. | Thread | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Thread | One sequence of instructions a program runs; a program can have several. | Concurrency | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Thread) |
| Synchronous | Each task waits for the previous one to finish. | Asynchronous | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Synchronous) |
| Promise | An object standing for a value that will be ready later, or an error. | Callback | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Promise) |
| Call stack | The list that tracks which function is running and where to return. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Call_stack) |

### Performance

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Big O notation | A way to describe how cost grows as input grows. | Best, worst and average case | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Best, worst and average case | The least, most and typical resources an algorithm uses. | Big O notation | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Algorithmic efficiency | How much time or memory an algorithm uses. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Benchmark | Running standard tests to compare performance. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Binary search | Finding a value in a sorted list by halving the range each step. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Insertion sort | A simple sort that builds the sorted list one item at a time. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Divide and conquer | Splitting a problem into smaller ones, solving them and combining the results. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Garbage collection | Automatically freeing memory that's no longer used. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Garbage_collection) |
| Latency | The delay between asking for something and it starting to arrive. | Bandwidth | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Latency) |
| Bandwidth | The maximum rate data can move across a path. | Latency | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Jank | Choppy, stuttering scrolling or animation. | Long task | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Jank) |
| Long task | Work that blocks the main thread for over 50 ms. | Jank | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Long_task) |
| Reflow | The browser recalculating the layout of the page; a repaint follows. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Reflow) |
| Render-blocking | A resource the browser must load before it can show the page. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Render-blocking) |
| Code splitting | Breaking code into chunks that load only when needed. | Tree shaking | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Code_splitting) |
| Tree shaking | Removing code that's never used from the final bundle. | Minification; Code splitting | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Tree_shaking) |
| Minification | Removing unneeded characters from code to make it smaller. | Tree shaking | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Minification) |
| Prefetch | Loading something in the background before it's needed. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Prefetch) |

### Web and networking

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| API | A defined way for software parts to talk to each other. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Client | Software or hardware that uses a service a server provides. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| DNS | The system that turns domain names into IP addresses. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| REST | A style for web APIs built around resources and standard HTTP methods. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/REST) |
| CRUD | Create, read, update and delete, the four basic data operations. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/CRUD) |
| CORS | Rules that let a server allow requests from other origins. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/CORS) |
| Rate limit | A cap on how many requests are allowed in a time window. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Rate_limit) |
| Middleware | Software that sits between parts of a system and handles requests passing through. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Middleware) |
| SSR | Building the page's HTML on the server before sending it. | CSR | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/SSR) |
| SPA | A web app that loads one page and updates it without full reloads. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/SPA) |
| Polyfill | Code that adds a missing feature to older browsers. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Polyfill) |
| Progressive enhancement | Building a basic version that works everywhere, then adding extras where supported. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Progressive_Enhancement) |

### Testing, tools and delivery

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Debugging | Finding and fixing the defects that stop software working. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Compiler | A program that turns source code into another, usually lower-level, language. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| IDE | An app with an editor, build tools and debugger in one place. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Integration testing | Testing modules together as a group, after unit testing. | Smoke test | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Smoke test | A quick check that the most important functions basically work. | Integration testing | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Smoke_test) |
| Fuzzing | Feeding random or broken input to find crashes and bugs. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Fuzzing) |
| Continuous integration (CI) | Merging code changes often so the codebase keeps working. | Continuous delivery | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Continuous delivery | Shipping in short cycles so a release can happen anytime. | Continuous deployment | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Continuous deployment | New features roll out automatically. | Continuous delivery | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Incremental build model | Building and testing a product in small additions. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Fault-tolerant system | A system that keeps working despite errors or breakdowns. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Filter | A program that turns one data stream into another, often chained. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Input/output (I/O) | How a system receives data and sends results. |  | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |

### Security

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Encryption | Encoding information so only authorised parties can read it. | Hash function | [Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science) |
| Sanitization | Cleaning input so it can't do harm, like stripping script tags. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Sanitization) |
| Principle of least privilege | Give each part only the access it needs. |  | [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Principle_of_least_privilege) |

## Sources

- [Wikipedia: Glossary of computer science](https://en.wikipedia.org/wiki/Glossary_of_computer_science)
- MDN Web Docs Glossary, one page per term (linked in each row)
- Core entries: the source named on each entry

The Wikipedia computer science glossary was read from A to I only; the page cut off after that.
