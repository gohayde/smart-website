# Reference Analysis Protocol

Use this protocol to turn a live website, recording, or screenshot sequence into an implementation-ready experience map.

## Contents

1. Evidence strategy
2. Global shell analysis
3. Hero analysis
4. Section-by-section analysis
5. Motion notation
6. Scroll and interaction analysis
7. Layering analysis
8. Responsive inference
9. Experience-map template

## 1. Evidence strategy

Start with one uninterrupted top-to-bottom pass. Its purpose is orientation, not pixel measurement. Identify the number of sections, narrative arc, high-motion moments, major color or surface changes, and repeated motifs.

Then inspect only state boundaries:

- page before interaction
- first visible animation frame
- hero settled state
- immediately before and after each transition
- pin entry, middle, and release
- interactive rest, hover, active, and open states
- final viewport before the footer and page end

For a video, record timestamps. For a live page, record approximate scroll position as viewport multiples or progress within the section.

Confidence levels:

- `observed`: directly visible or interactively confirmed
- `strong inference`: supported by multiple frames or consistent geometry
- `weak inference`: plausible but not confirmed
- `new-brand decision`: intentionally designed rather than copied

Do not describe weak inference as observed fact.

## 2. Global shell analysis

Record:

- body background and whether sections sit above a persistent canvas
- header position: normal, absolute, fixed, sticky, hidden-on-scroll, or theme-switching
- header height, gutters, alignment, and overlay behavior
- global maximum width and full-bleed exceptions
- grid columns and recurring alignment lines
- persistent decorations, cursor, progress, grain, gradients, or ambient media
- scroll model: native, smooth, snapping, horizontal, or mixed
- route or anchor navigation behavior
- footer scale, density, and transition into page end

Identify whether the page uses one persistent stage with scenes passing through it or independent stacked sections.

## 3. Hero analysis

Capture the hero in chronological states.

### Structure

- header relationship
- headline container and line breaks
- eyebrow, subheading, CTAs, proof, or metadata
- dominant media or graphic
- foreground, midground, and background elements
- viewport height and content alignment
- clipping and overflow boundaries
- scroll cue or continuation element

### Load sequence

Record the order, not merely the effects:

1. background or curtain state
2. logo/header arrival
3. headline line or word reveal
4. supporting copy and CTA arrival
5. media reveal or scale
6. decorative layer arrival
7. scroll-ready settled state

For each step record delay, duration, overlap, easing character, and transform origin. Note whether the page blocks scrolling until the intro finishes.

### Hero exit

Determine what happens on initial scroll:

- headline translates, scales, blurs, clips, or fades
- media expands, recedes, pins, masks, or hands off to the next section
- header changes theme or position
- next section overlays, pushes, or is revealed underneath
- background color interpolates or cuts

## 4. Section-by-section analysis

Create one row per section with:

- section ID and narrative purpose
- approximate height in viewport units
- entry condition
- settled composition
- active scroll behavior
- exit condition
- transition into the next section
- mobile transformation

Analyze composition through:

- dominant axis: vertical, horizontal, diagonal, radial, or layered depth
- balance: centered, asymmetric, split, edge-aligned, or floating
- scale contrast between headline, body, and media
- density and whitespace distribution
- crop and aspect ratio behavior
- repeated grid lines and intentional breaks
- foreground occlusion and depth cues

## 5. Motion notation

Use a table with these fields:

| Element | Entry state | Active/final state | Exit state | Trigger | Range/duration | Ease/scrub | Layer | Mobile |
|---|---|---|---|---|---|---|---|---|

Use numeric estimates where useful:

- `y: 18vh -> 0`
- `scale: 1.18 -> 1`
- `opacity: 0 -> 1`
- `clip-path: inset(100% 0 0) -> inset(0)`
- `rotation: -4deg -> 0`
- `start: top 80%`
- `pin: 220vh`
- `scrub: direct / damped / discrete`

Describe easing by character if the exact curve is unknown: fast-out-soft-in, elastic overshoot, linear scrub, heavy cinematic deceleration, or stepped editorial reveal.

## 6. Scroll and interaction analysis

### Sticky and pinned scenes

Separate CSS sticky behavior from timeline pinning.

Record:

- containing section height
- sticky element top offset
- pin start and end
- whether pin spacing pushes subsequent content
- which elements animate while pinned
- state at release
- whether the next section covers or follows the scene

### Parallax

Identify relative speeds rather than arbitrary movement:

- background speed ratio
- main content speed ratio
- foreground speed ratio
- direction and transform axis
- whether movement is viewport-based or pointer-based

### Reveals

Identify whether the reveal uses opacity, translation, mask, clipping, scale, blur, splitting, or combinations. Preserve sequencing and overlap before copying exact distances.

### Hover and pointer behavior

Record:

- trigger area
- visual state change
- cursor change
- media swap or preview
- text/icon displacement
- magnetic or pointer-follow strength
- exit behavior and cancellation
- touch fallback

### Navigation and overlays

Record open/close triggers, scroll lock, focus behavior, backdrop, panel origin, stagger, route transition, and header theme changes.

## 7. Layering analysis

Build a layer stack:

1. global background/canvas
2. ambient or fixed decorative layer
3. section background
4. section media
5. primary text/content
6. foreground occluders or masks
7. sticky header/navigation
8. menu/modal/cursor overlays

For each layer note:

- containing block
- positioning mode
- z-index relationship
- blend mode, opacity, filter, and mask
- clipping parent
- whether it creates a stacking context
- whether it persists across sections

Many fidelity failures are stacking-context errors, not animation errors.

## 8. Responsive inference

Inspect real responsive states whenever possible. If only desktop evidence exists, preserve hierarchy instead of shrinking everything uniformly.

Decide for each behavior:

- retain exactly
- shorten
- simplify
- replace with discrete reveal
- disable because pointer or wide viewport is required

Mobile priorities:

- readable headline wraps
- sufficient tap targets
- no clipped primary content
- stable sticky heights
- bounded pinned duration
- no horizontal overflow
- no hover-only information
- media crops chosen intentionally

## 9. Experience-map template

Use this structure in `docs/FEEL-MAP.md`:

```markdown
# Feel Map

## Sources
- Live URL:
- Recording:
- Viewports:
- Inspection date:

## Experience summary
- Narrative arc:
- Visual rhythm:
- Motion character:
- Interaction character:

## Global shell
- Header:
- Grid/gutters:
- Scroll model:
- Persistent layers:

## Hero timeline
| Step | Element | From | To | Trigger | Timing | Notes |
|---|---|---|---|---|---|---|

## Section inventory
| # | Section | Composition | Entry | Active scroll | Exit/transition | Mobile |
|---|---|---|---|---|---|---|

## Layer stack
| Layer | Positioning | Scope | Stack relationship | Effects |
|---|---|---|---|---|

## Interactions
| Control | Input | Response | Timing | Touch/keyboard fallback |
|---|---|---|---|---|

## Experience invariants
- ...

## Brand replacements
- ...

## Uncertainties
- Observation:
  Confidence:
  Implementation decision:
```
