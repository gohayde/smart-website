# Motion and Implementation Guide

Use this guide to translate the experience map into stable production code.

## Contents

1. Architecture selection
2. Component and timeline organization
3. Load choreography
4. Scroll choreography
5. Sticky and pinned scenes
6. Responsive motion
7. Accessibility and reduced motion
8. Performance and lifecycle safety

## 1. Architecture selection

Choose the lightest mechanism that accurately expresses the mapped behavior.

Use CSS when:

- animation is state-driven and local
- one or two properties transition
- no coordinated scroll progress is required
- the effect is a hover, focus, menu, or simple entrance

Use Framer Motion when:

- the project is React-based
- component mount/unmount states matter
- layout animation or variants simplify sequencing
- viewport reveals are moderate and independent

Use GSAP when:

- exact timeline overlap matters
- many layers share one master sequence
- transform origins and nested sequencing require precision
- a cinematic intro must remain deterministic

Use ScrollTrigger when:

- the scene pins
- animation scrubs with scroll progress
- multiple layers move at different rates
- start and end positions must be inspected and tuned
- refresh and resize behavior must be controlled

Prefer native sticky when the element simply remains within its container and no timeline synchronization is needed.

## 2. Component and timeline organization

Keep semantic markup independent from motion orchestration.

Recommended organization:

- one component per meaningful section
- local refs contained by the section
- one timeline per cinematic section
- one master hero timeline for load choreography
- data-driven repeated content rather than duplicated markup
- centralized motion tokens for durations, eases, stagger, and reduced-motion rules

Scope selectors to the component. Avoid broad document selectors that animate unrelated elements.

In React:

- create timelines after DOM mount
- scope and revert GSAP contexts during cleanup
- kill ScrollTriggers created by the component
- refresh after media dimensions settle when necessary
- guard development strict-mode double invocation
- avoid recreating timelines on every render

## 3. Load choreography

Implement the settled hero first. Then stage the intro backward from that state.

Use a master timeline with labels for meaningful phases:

- `curtain`
- `brand`
- `headline`
- `support`
- `media`
- `ready`

Preserve overlap. Cinematic sequences often feel slow when every step waits for the previous step to finish.

Avoid a flash of final content before animation initialization. Use an animation-ready class, CSS initial state, or server-safe progressive reveal. Ensure content remains visible if JavaScript fails.

Do not indefinitely block scrolling. If the intro uses scroll lock, release it on completion, interruption, error, and reduced-motion paths.

## 4. Scroll choreography

Translate section progress into state deliberately.

For scrubbed scenes:

- define the visual state at progress 0, 0.5, and 1
- map progress continuously only where the reference does
- use discrete timeline events for editorial reveals that should snap into place
- use damped scrub only when the reference has visible inertia
- avoid adding parallax to every section

Tune start/end against visual landmarks, not arbitrary numbers. Examples:

- start when section top reaches viewport bottom
- settle when headline baseline reaches the visual center
- release when final media edge clears the frame

Keep scroll distances proportional to the story. Long pin ranges with little visual change feel broken.

## 5. Sticky and pinned scenes

Before using pinning, confirm:

- parent height supplies sufficient scroll range
- pin spacer behavior matches the layout
- header offset is included
- overflow ancestors do not break sticky behavior
- mobile browser viewport changes do not create severe jumps

For a typical pinned narrative:

1. Create a tall outer section representing the scroll range.
2. Place a viewport-sized sticky or pinned stage inside it.
3. Keep all scene layers within the stage.
4. Animate scene state using normalized progress.
5. Define a clean final state before release.
6. Let the following section begin without a blank spacer or sudden overlap.

If mobile pinning produces excessive empty space or poor control, replace it with shorter stacked scenes while preserving narrative order.

## 6. Responsive motion

Do not derive mobile solely by scaling desktop values.

Use breakpoints or match-media logic to rebuild timelines when structure changes. For each animation decide:

- identical behavior with smaller distances
- same sequence with shorter duration
- simplified reveal
- static composition
- alternate stacking order

Kill old timeline and trigger instances before creating breakpoint-specific replacements.

Use dynamic viewport units carefully. Test address-bar expansion and contraction on mobile.

## 7. Accessibility and reduced motion

Respect `prefers-reduced-motion: reduce`.

Reduced-motion mode must:

- reveal all essential content immediately or with a minimal fade
- remove scrubbed parallax and large travel
- avoid auto-playing disorienting zooms
- preserve navigation and information order
- keep interactive feedback clear

Maintain semantic headings, accessible buttons and links, visible keyboard focus, escape-to-close overlays, correct focus restoration, and usable touch interactions.

Do not split text into inaccessible fragments without preserving an accessible label or readable DOM order.

## 8. Performance and lifecycle safety

Animate `transform` and `opacity` where possible. Use `will-change` temporarily and sparingly.

Prevent common failures:

- reserve media dimensions to avoid layout shift
- preload only critical hero media
- lazy-load below-the-fold assets
- compress large video and images
- pause offscreen or hidden video
- avoid continuous pointer listeners without throttling
- batch reads and writes
- do not animate expensive filters across large surfaces unless essential
- use passive scroll listeners when native listeners are unavoidable
- avoid nested smooth-scrolling systems

Validate timeline cleanup on route changes, hot reload, resize, orientation change, menu open/close, and reduced-motion changes.
