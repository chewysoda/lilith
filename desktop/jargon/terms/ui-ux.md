# UI/UX design terms

101 terms: 16 core entries that the translator already uses, plus 85 more collected from the glossaries listed at the end.

> **Every entry here is unchecked.** Plain meanings are short paraphrases of the source, not quotes. Open the source link before relying on one.

The core entries have the full format: plain meaning, when to use it and when not, what it gets confused with, and the messy phrases people type. The extra terms have the term, a plain meaning, any close twin that appears in the same list, and the source. Use-when notes and messy phrases for those are still to be written.

## Core entries (in the translator)

### Contrast (minimum)
- **Plain meaning:** Text needs enough contrast against its background, at least 4.5 to 1 for normal text.
- **Use when:** Text is hard to read or you need to pass an accessibility check.
- **Not when:** You mean using emphasis to order the page (that is visual hierarchy).
- **Messy phrases:** color contrast, text contrast, contrast ratio, wcag contrast, 4.5 to 1, text hard to read on background, wcag 1.4.3
- **Source:** [Understanding SC 1.4.3 Contrast (Minimum), WCAG 2.2 (W3C)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

### Target size (minimum)
- **Plain meaning:** Clickable things should be at least 24 by 24 CSS pixels, unless an exception applies.
- **Use when:** You need an accessibility rule for how small a control can be.
- **Not when:** You mean the general idea that bigger closer targets are faster (Fitts's law).
- **Often confused with Fitts's law:** Target size is a fixed accessibility minimum; Fitts's law is a general rule about speed.
- **Messy phrases:** minimum target size, tap target size, click target too small, wcag 2.5.8, 24 by 24 pixels, touch target
- **Source:** [Understanding SC 2.5.8 Target Size (Minimum), WCAG 2.2 (W3C)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

### Modal dialog
- **Plain meaning:** A popup on top of the page that blocks everything else until you deal with it.
- **Use when:** You need the user to answer or confirm something before going on.
- **Not when:** The user should keep working while the panel is open (that is a nonmodal dialog).
- **Often confused with Nonmodal dialog:** A modal blocks the page until answered; a nonmodal dialog leaves the page usable.
- **Messy phrases:** modal, popup that blocks the page, overlay dialog, lightbox, blocking popup, dialog you must close first
- **Source:** [Modal and Nonmodal Dialogs (NN/g)](https://www.nngroup.com/articles/modal-nonmodal-dialog/)

### Nonmodal dialog
- **Plain meaning:** A panel or popup that leaves the rest of the page usable.
- **Use when:** People need to look at or edit the page while the panel is open.
- **Not when:** You must stop the user until they decide something (that is a modal dialog).
- **Often confused with Modal dialog:** A nonmodal dialog leaves the page usable; a modal blocks it until answered.
- **Messy phrases:** modeless dialog, non-modal, side panel that does not block, floating panel, popup that lets you keep working, non blocking dialog
- **Source:** [Modal and Nonmodal Dialogs (NN/g)](https://www.nngroup.com/articles/modal-nonmodal-dialog/)

### Empty state
- **Plain meaning:** What a panel shows when there is no content yet or it cannot be shown.
- **Use when:** A list or dashboard can be empty and you need to design what it shows.
- **Not when:** Content is on its way and you want to show loading (that is a skeleton screen).
- **Often confused with Skeleton screen:** An empty state has no content to show; a skeleton screen is a placeholder while content loads.
- **Messy phrases:** nothing here yet screen, blank screen with no data, no results screen, first run empty screen, zero state, no items yet
- **Source:** [Designing Empty States in Complex Applications (NN/g)](https://www.nngroup.com/articles/empty-state-interface-design/)

### Skeleton screen
- **Plain meaning:** While a page loads, show gray outlines of the layout instead of a blank screen.
- **Use when:** A page or panel takes a few seconds to load and looks broken while empty.
- **Not when:** There is simply no content yet (that is an empty state), or the wait is long and needs a progress bar.
- **Often confused with Empty state:** A skeleton screen means content is coming; an empty state means there is no content to show.
- **Messy phrases:** skeleton loader, skeleton loading, placeholder while loading, gray boxes while loading, loading placeholder, content placeholder
- **Source:** [Skeleton Screens 101 (NN/g)](https://www.nngroup.com/articles/skeleton-screens/)

### Progressive disclosure
- **Plain meaning:** Show the basic options first and put advanced or rare ones one step away.
- **Use when:** A screen is crowded and most people only need a few of the options.
- **Not when:** You mean guiding people through steps in order (staged disclosure) or loading data later for speed (that is lazy loading in code).
- **Often confused with Staged disclosure:** Progressive disclosure hides rare options behind a layer; staged disclosure walks the user through steps in order.
- **Messy phrases:** show advanced options later, hide advanced settings, show more on demand, advanced section, reveal details when needed, show the basics first, hide the rest until needed
- **Source:** [Progressive Disclosure (Nielsen Norman Group)](https://www.nngroup.com/articles/progressive-disclosure/)

### Staged disclosure
- **Plain meaning:** Walk people through a task in a fixed order of steps, one screen at a time.
- **Use when:** The task has a clear order and the steps do not depend on going back and forth.
- **Not when:** People need to switch between steps often, or you only want to hide rarely used options (progressive disclosure).
- **Often confused with Progressive disclosure:** Staged disclosure is a sequence of steps; progressive disclosure is core features first with advanced ones tucked away.
- **Messy phrases:** wizard, step by step flow, multi-step form, one step at a time, setup wizard, guided steps
- **Source:** [Progressive Disclosure (Nielsen Norman Group)](https://www.nngroup.com/articles/progressive-disclosure/)

### Signifier
- **Plain meaning:** A visible cue that tells people what they can do with something, like a button that looks pressable.
- **Use when:** People do not realize something is clickable or draggable.
- **Not when:** You mean what you want the element to do, rather than how it looks (that is the action itself, not a cue).
- **Messy phrases:** perceived affordance, visual cue, looks clickable, hint that it can be clicked, flat button doesnt look clickable, clickability cue
- **Source:** [Beyond Blue Links: Making Clickable Elements Recognizable (NN/g)](https://www.nngroup.com/articles/clickable-elements/)

### Information architecture
- **Plain meaning:** How the content and features are organized and named underneath the screens.
- **Use when:** People cannot find things because of how content is grouped or named.
- **Not when:** You mean the visible menus, tabs and breadcrumbs themselves (that is navigation).
- **Often confused with Navigation:** Information architecture is the hidden structure; navigation is the visible UI built on it.
- **Messy phrases:** ia, site structure, how content is organized, content structure, menu structure, where things live in the app, sitemap and labels
- **Source:** [The Difference Between Information Architecture and Navigation (NN/g)](https://www.nngroup.com/articles/ia-vs-navigation/)

### Navigation
- **Plain meaning:** The visible menus, tabs, breadcrumbs and links people use to move around.
- **Use when:** You are designing the menus or tabs people click to move around.
- **Not when:** The real problem is how content is grouped and named (that is information architecture).
- **Often confused with Information architecture:** Navigation is what you see and click; information architecture is the structure underneath.
- **Messy phrases:** nav, menus and tabs, navbar, breadcrumbs, sidebar menu, how people move between pages
- **Source:** [The Difference Between Information Architecture and Navigation (NN/g)](https://www.nngroup.com/articles/ia-vs-navigation/)

### Cognitive load
- **Plain meaning:** How much thinking it takes to use the interface.
- **Use when:** Users feel overwhelmed or make mistakes because there is too much to process.
- **Not when:** You mean specifically that more choices slow decisions (Hick's law) or that small far targets are slow to hit (Fitts's law).
- **Messy phrases:** mental load, too much to think about, overwhelming screen, mental effort, brain overload, too many things at once
- **Source:** [Minimize Cognitive Load to Maximize Usability (NN/g)](https://www.nngroup.com/articles/minimize-cognitive-load/)

### Fitts's law
- **Plain meaning:** Big and close targets are quicker to hit than small and far ones.
- **Use when:** Important buttons are small, or far from where the pointer usually is.
- **Not when:** The issue is too many options to choose from (Hick's law).
- **Often confused with Hick's law:** Fitts's law is about reaching a target; Hick's law is about choosing among many.
- **Messy phrases:** fitts law, fitt's law, bigger buttons are easier to hit, button too small, target too far, hard to click
- **Source:** [Fitts's Law and Its Applications in UX (NN/g)](https://www.nngroup.com/articles/fitts-law/)

### Hick's law
- **Plain meaning:** The more choices you show, the longer people take to decide.
- **Use when:** A menu or screen offers too many options at once.
- **Not when:** The problem is that buttons are small or far away (Fitts's law).
- **Often confused with Fitts's law:** Hick's law is about the number of choices; Fitts's law is about the size and distance of a target.
- **Messy phrases:** hick-hyman law, hicks law, too many choices, more options slower decisions, choice overload, long menu is slow
- **Source:** [Hick's Law: Designing Long Menu Lists (NN/g video)](https://www.nngroup.com/videos/hicks-law-long-menus/)

### Proximity
- **Plain meaning:** Things placed close together look like they belong together.
- **Use when:** Labels sit equally far from two fields, or groups of controls blur together.
- **Not when:** You mean the overall order of importance on the page (that is visual hierarchy).
- **Often confused with Visual hierarchy:** Proximity is grouping by distance; visual hierarchy is the overall order of attention.
- **Messy phrases:** gestalt proximity, law of proximity, group related things together, spacing shows what belongs together, things close together look related, grouping by spacing
- **Source:** [Proximity Principle in Visual Design (NN/g)](https://www.nngroup.com/articles/gestalt-proximity/)

### Visual hierarchy
- **Plain meaning:** Arrange the page so the eye sees the most important things first.
- **Use when:** Everything on screen competes for attention and the main action is hard to find.
- **Not when:** You mean only how items are grouped by spacing (that is proximity) or how content is organized and named (information architecture).
- **Often confused with Proximity:** Visual hierarchy is the overall order of importance; proximity is one tool for it, grouping by closeness.
- **Messy phrases:** hierarchy, what to look at first, make the important thing stand out, order of importance on the page, everything looks the same importance, emphasis
- **Source:** [Visual Hierarchy in UX: Definition (NN/g)](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)

## More terms, by subtopic

### Research

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| User research | Understanding target users and their problems, usually the first design step. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Qualitative user research | Research into users' thoughts and motives that isn't measured in numbers, like interviews. | Quantitative user research | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Quantitative user research | Measurable data about users, like visitor counts or drop-off rates. | Qualitative user research | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| User interview | Asking users about their thoughts, goals and pain points. | Focus group | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Focus group | A moderated group discussion about a product. | User interview | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Surveys | Collecting answers from many users at low cost. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Contextual enquiry | Watching and interviewing users where they actually use the product. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Diary study | Participants log their activities and feelings over time. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Stakeholder interviews | Talking with people invested in the product to learn the business goals. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Competitor analysis | Looking at rival products' strengths, weaknesses and what users will expect. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Task analysis | Studying the steps users take to reach a goal. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Affinity map | Grouping research findings into clusters of similar themes. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Persona | A fictional user built from research, with goals and needs. | Empathy map | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Empathy map | A four-part chart of what users say, think, do and feel. | Persona | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Pain points | Problems or frustrations users hit during an experience. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Mental model | What a user believes about how a product works. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| End user | The person who will actually use the product. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |

### Testing and evaluation

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Usability | How easily users can do what they want with a product. | Accessibility | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Usability testing | Watching representative users try tasks to find problems. | User testing | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| User testing | Testing with real users to see whether the solution is needed. | Usability testing | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| A/B testing | Comparing two versions that differ in one element to see which works better. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Card sorting | Participants group labelled cards to shape the information architecture. | Tree testing | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Tree testing | Checking how easily people find things in a site's structure. | Card sorting | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Heuristics | Rules of thumb; heuristic evaluation judges an interface against them. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| UX audit | Reviewing an existing product for experience problems. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Eye tracking | Tracking where users look on a design. | Heatmap | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Heatmap | A colour map of where users spend time or attention. | Eye tracking | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Clickstream analysis | Recording the sequence of clicks or pages a user visits. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Beta testing | Releasing an unfinished product to a small group to find problems. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |

### Structure and flows

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Sitemap | A diagram of how a site's pages are prioritised, linked and labelled. | Information architecture | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Breadcrumb | A trail showing where you are in a site and how you got there. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| User flow | A diagram of the path a user takes to finish a task. | User journey map | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| User journey map | A picture of a user's touchpoints with a product over time. | User flow | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Storyboard | A comic-strip picture of a user's experience with the product. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| User stories | Short statements of who the user is, what they want and why. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Onboarding | Getting new users familiar with a product. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |

### Visual and interface design

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| User interface (UI) | Where people and computers interact: controls, navigation and information. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| UI elements | Building blocks like buttons, forms, menus and carousels. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Modal | A pop-up over the main screen that must be completed or closed. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Affordances | The actions an object suggests, like a button inviting a click. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Visual design | Using text, images, colour and type to shape the experience. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Typography | How text is arranged and styled. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| White space | Empty space around elements that adds clarity. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Grid system | Rows and columns that line up page elements consistently. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Above the fold | Content visible without scrolling. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Gestalt principles | Rules for how people group things they see, like nearness meaning related. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Flat design | A style of simple 2D shapes and bright colours. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Consistency | Keeping design uniform so users don't relearn things. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Animation design | Moving graphics that give feedback after an action. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Responsive design | Making designs work on different screen sizes. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Microcopy | Short interface text like button labels and error messages. | UX writing | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| UX writing | Planning and writing the text that guides users through an interface. | Microcopy | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |

### Prototyping and deliverables

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Wireframe | A bare layout showing where things sit on a screen. | Mockup; Prototype | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Mockup | A static picture of the product with colour and type added. | Wireframe; Prototype | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Prototype | A working model of the product used for feedback before building. | Mockup | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Fidelity | How close a wireframe or prototype is to the final product. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Design deliverables | Outputs of the design process like personas, maps and prototypes. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Design system | A shared source of design parts, rules and practices for a team. | Style guide | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Style guide | A document of standards to keep design consistent. | Design system | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Design patterns | Reusable solutions to common usability problems. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Design debt | Problems caused by design shortcuts that hurt the experience later. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Case study | A portfolio write-up of a project's problem, methods and outcome. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |

### Psychology and principles

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Accessibility | How far everyone, including disabled people, can use a product. | Inclusive design | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Inclusive design | Methods for making products that work for people of all backgrounds and abilities. | Accessibility | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Dark UX | Design that tricks users into actions they didn't want. | Ethical design | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Ethical design | Designing with user wellbeing in mind. | Dark UX | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Intuitive design | Design users understand without instructions. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |

### Process and strategy

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Design thinking | A problem-solving process: empathise, define, ideate, prototype, test. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Ideation | Generating as many ideas as possible without judging them. | Brainstorming | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Brainstorming | Sharing ideas quickly without much deliberation. | Ideation | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| How Might We | Rewording a problem as a question to start generating ideas. | Problem statement | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Problem statement | A short statement defining the problem to solve. | How Might We | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Design sprint | A five-day method for quickly building and testing a prototype. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Iterative design | Refining a product continually rather than launching once. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Lean UX | Getting feedback early and improving in short cycles. | Agile UX | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Agile UX | Applying agile development to UX with short build cycles. | Lean UX | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| User-centred design | Putting users at the centre through early involvement and feedback. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| MVP | The smallest launchable, usable version of a product. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Decision matrix | Scoring options against criteria to prioritise ideas. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Product roadmap | A plan of a product's vision, goals and priorities. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| UX strategy | Linking design work to business goals with a vision and measures. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Customer experience (CX) | The whole experience a customer has with a brand; UX is part of it. | UX design | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| UX design | Shaping how users feel when using a product. | Customer experience (CX); User interface design | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| User interface design | Designing how a digital product looks, feels and behaves. | UX design | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |
| Interaction design (IxD) | The part of UX about how users and products interact. |  | [Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/) |

## Sources

- [UX Design Institute: Glossary of UX terms](https://www.uxdesigninstitute.com/blog/glossary-ux-terms/)
- Core entries: the source named on each entry

The UX Design Institute glossary is a training provider's list, so treat it as less authoritative than a standards body. Tool names (Figma, Sketch and so on) were left out.
