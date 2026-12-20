---
name: feel-creation
description: Analyze a live inspiration website, screen recording, uploaded video, or screenshot sequence and rebuild its page structure, visual rhythm, motion choreography, scroll storytelling, transitions, layering, and interaction logic for a different brand. Use when the user asks to copy the feel, interaction system, animation logic, layout system, cinematic experience, sticky or pinned storytelling, or high-fidelity behavior of a reference without copying its brand identity, proprietary copy, or assets. Supports complete landing-page implementation, hero-first prototypes, reference-site reverse engineering, and responsive motion recreation.
---

# Feel Creation

> **Where this fits:** part of the GoHayde `client-website-workflow`. Phase 6 (build) when the reference is a live website or screen recording. For a still image, use `reference-clone`.

Recreate the experience system of a reference website for a new brand. Preserve the structural and behavioral grammar; replace the identity, content, assets, and visual expression.

Treat this as reverse engineering followed by controlled redesign, not loose inspiration and not pixel-for-pixel brand cloning.

## Operating contract

Deliver a working implementation unless the user asks only for analysis. Do not stop at a moodboard, generic design advice, or a written animation list.

Preserve, when present:

- page and section order
- layout logic and composition
- visual rhythm and density
- viewport occupation and whitespace cadence
- hero staging and on-load choreography
- scroll-based storytelling
- sticky, pinned, reveal, parallax, scale, fade, clip, mask, and transform behavior
- interaction patterns and transition logic
- foreground, midground, and background layering
- cinematic pacing and perceived polish

Replace:

- brand name, logo, wordmark, and distinctive marks
- headlines, subheadings, body copy, labels, and CTA text
- product, service, offer, and business messaging
- photography, video, illustrations, icons, and graphic motifs
- color palette and brand-specific typography
- proprietary UI artwork, exact decorative signatures, and source code

The result must feel like the same interaction system redesigned for a genuinely different brand.

## Mandatory references

Read the following files before acting:

- Read [reference-analysis.md](references/reference-analysis.md) before inspecting a live site or video.
- Read [motion-and-implementation.md](references/motion-and-implementation.md) before choosing the frontend and animation architecture.
- Read [originality-and-qa.md](references/originality-and-qa.md) before final implementation and verification.

Do not partially read a selected reference. Read each required file completely.

## Source decision tree

Use the strongest available source in this order:

1. Live URL plus recording: inspect the live site for exact interaction state and use the recording to confirm intended choreography.
2. Live URL only: browse, hover, click, resize, and scroll it directly.
3. Recording plus screenshots: use the recording for chronology and screenshots for exact composition.
4. Recording only: extract metadata and representative frames, then use playback only for uncertain transitions.
5. Screenshot sequence: infer state changes conservatively and document uncertain behavior.
6. Single screenshot: reproduce visible composition; do not invent elaborate motion and claim it came from the reference.

Prefer the live URL whenever it represents the same page. It is faster and exposes hover states, pinned ranges, navigation behavior, responsive changes, and real scroll distances.

If the user provides a recording and a likely live-site URL is missing, ask for the URL only when doing so will materially reduce analysis time. Continue with the recording if the user wants immediate progress.

## Workflow

### 0. Confirm scope before analysis

Before inspecting the reference, use `AskUserQuestion` (not plain text) to confirm whatever isn't already obvious from the request or project context:

- **Source type** — live URL, screen recording, uploaded video, or screenshot sequence (skip if already provided).
- **Scope** — hero + first transition only, or the complete landing page.
- **Deliverable** — working implementation, or analysis/experience-map only.
- **New brand identity** — confirm the target brand/product/colors/fonts to substitute in, pointing to `DESIGN.md`/`CONTEXT.md` if present rather than re-asking.

Do not proceed to source inspection until scope and deliverable are confirmed — re-analysis after starting on the wrong scope wastes the bounded-evidence pass in step 2.

### 1. Establish project boundaries

Inspect the current repository before creating or changing files.

Determine:

- whether this is a new build or an existing project
- the actual application root
- framework, package manager, scripts, and existing motion libraries
- protected user changes and unrelated dirty files
- available brand context, design system, copy, and media
- target routes and whether only one page is in scope
- desktop, tablet, and mobile requirements

Do not replace the framework or delete existing work merely to simplify implementation.

If a project design system exists, treat it as the identity layer. The reference controls experience logic; the project design system controls brand expression.

### 2. Capture bounded evidence

Analyze the reference once, systematically. Avoid repeatedly replaying the full recording or casually scrolling the site without recording conclusions.

Capture:

- one broad structural pass covering the entire page
- the initial load state and settled hero state
- three to six representative scroll checkpoints
- every major section transition
- hover, pointer, menu, CTA, carousel, accordion, or media interaction states
- desktop and mobile behavior when accessible

For recordings, identify frames around state boundaries rather than extracting every frame. For live sites, record approximate scroll ranges and viewport-relative positions.

Do not begin scaffolding, dependency installation, or component coding until the experience map is sufficient to prevent avoidable rework.

### 3. Build the experience map

Create a compact implementation record in the project, preferably `docs/FEEL-MAP.md`. If the project uses `CONTEXT.md` as its source of truth, link the map from it or place a concise summary under its design section.

Record:

- source URL and/or recording path
- viewport and device assumptions
- global shell and navigation behavior
- section inventory in exact order
- composition of each section
- element layering and stacking relationships
- entry, active, and exit state for each animated element
- trigger type and approximate timing
- sticky or pinned duration and release behavior
- transition style between sections
- interaction states and user inputs
- mobile adaptation strategy
- uncertainties and evidence confidence
- replacement plan for brand, copy, color, media, icons, and graphic language

Use the state model `entry -> active -> exit` for every meaningful animated section. Avoid vague notes such as “nice parallax.”

### 4. Separate invariant and replacement layers

Create two explicit lists before coding.

Experience invariants:

- hierarchy and section sequence
- proportions, alignment logic, and viewport occupation
- motion path and transform origin
- sequencing, overlap, pacing, and easing character
- scroll trigger, pinning, scrub, and release behavior
- interaction causality and transition grammar

Brand replacements:

- names, copy, proof, and calls to action
- palette roles and typography
- media and illustration system
- icons, cursor treatment, texture, and decorative motifs
- product or service semantics

When a reference-specific brand element drives layout, preserve its spatial role but redesign its visual form.

### 5. Select the implementation architecture

Prefer the repository's existing stack. Add libraries only when the observed behavior justifies them.

Typical selection:

- CSS transitions and keyframes for simple load reveals, hover states, and isolated transforms
- Framer Motion for component-state animation and moderate viewport reveals in React
- GSAP timelines for tightly sequenced cinematic loads
- GSAP ScrollTrigger for pinned scenes, scrubbed transforms, coordinated multi-layer parallax, and long scroll narratives
- native `position: sticky` for stable sticky layouts that do not require timeline control
- Lenis only when smooth scrolling materially contributes and does not break accessibility or ScrollTrigger synchronization

Do not use a motion library as decoration. Match the mechanism to the behavior.

### 6. Implement in fidelity order

Build in this sequence:

1. Page shell, section order, and major heights.
2. Hero settled composition without animation.
3. All section settled compositions.
4. Layering, clipping, masks, and overflow behavior.
5. On-load hero timeline.
6. Section transitions and viewport reveals.
7. Sticky, pinned, scrubbed, and parallax scenes.
8. Hover, menu, pointer, CTA, and media interactions.
9. Responsive adaptations.
10. Reduced-motion behavior.
11. Performance and cleanup.

Do not tune animation on top of incorrect geometry. A visually wrong settled state cannot be repaired with motion.

### 7. Use measurable motion states

For every important animation, define:

- target element and layer
- initial values
- final values
- trigger and start/end points
- duration or scroll range
- easing or scrub relationship
- stagger and overlap
- transform origin
- pin spacer and release behavior when relevant
- mobile substitute
- reduced-motion substitute

Prefer transforms and opacity. Animate layout properties only when necessary and measured.

### 8. Rebrand without flattening the system

Replace the reference identity before final polish, but retain its experience grammar.

Use the new brand to determine:

- palette roles, contrast, and surface treatment
- type family, weight contrast, tracking, and voice
- media subject, crop behavior, and art direction
- icon family and graphic primitives
- copy length compatible with the preserved composition
- CTA semantics and conversion hierarchy

Do not let replacement copy silently destroy line breaks, timing, or layout balance. Edit copy and responsive typography together.

### 9. Verify against checkpoints

Compare the implementation with the reference at the same viewport and equivalent scroll states.

Verify:

- hero first frame, intermediate load state, and settled state
- each section's top, midpoint, and exit when motion is substantial
- pin start, pin duration, and release
- foreground/background speed relationships
- overlap and clipping at transitions
- hover and menu state changes
- footer arrival and end-of-page spacing
- tablet and mobile reflow
- reduced-motion rendering

Use screenshots or side-by-side inspection where available. Fix the largest perceptual mismatches first: composition, scale, timing, then detail.

### 10. Finish production-ready

Run the repository's relevant lint, typecheck, test, and build commands. Load the page in a real browser and inspect console errors.

Confirm:

- no broken pin spacers or giant empty gaps
- no horizontal overflow
- no content hidden permanently after JavaScript errors
- no hydration-dependent first-frame flash
- no scroll lock after menus close
- no duplicated animation registration in development
- no stale timelines after resize or route change
- media dimensions prevent layout shift
- touch users are not dependent on hover
- accessible focus states remain visible

Do not claim high fidelity without browser verification.

## Fidelity hierarchy

When tradeoffs are necessary, prioritize:

1. section order and storytelling logic
2. settled composition and viewport occupation
3. animation sequence and trigger behavior
4. timing, overlap, easing, and transform origin
5. responsive adaptation
6. typography and media crop
7. decorative micro-details

## Non-negotiable originality rules

- Never copy source code, proprietary assets, logos, copy, or distinctive brand marks.
- Never present the result as affiliated with the reference brand.
- Do not reproduce a highly distinctive illustration or icon set with trivial color changes.
- Do not preserve factual claims, testimonials, prices, awards, clients, or certifications from the reference.
- Use user-provided or truthfully sourced content for the new brand.
- Keep the experience system, not the source identity.

## Communication rules

Keep progress updates short and evidence-based.

Report:

- what source was inspected
- the inferred section and motion system
- what remains uncertain
- what was implemented
- what was replaced for the new brand
- what was verified at desktop and mobile sizes
- any unavoidable fidelity differences and why

Do not make the user wait through repeated full-video analysis when the live URL is available.

## Final output contract

When implementation is requested, finish with:

- complete working landing page
- organized, maintainable code
- smooth motion faithful to the mapped reference behavior
- responsive desktop, tablet, and mobile layouts
- reduced-motion support
- no broken sticky or pinned regions
- no unexplained empty gaps
- verified interaction and scroll behavior
- concise list of changed files and checks performed

The acceptance test is: “the same interaction system, animation logic, visual rhythm, and layout style—redesigned for a completely new brand, product, and color direction.”
