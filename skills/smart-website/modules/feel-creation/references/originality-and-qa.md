# Originality and Quality Assurance

Use this guide to preserve experiential fidelity without copying identity, and to verify the final page proportionally.

## Contents

1. Feel-copy boundary
2. Replacement matrix
3. Visual fidelity review
4. Motion fidelity review
5. Responsive review
6. Production review
7. Acceptance report

## 1. Feel-copy boundary

Permitted adaptation targets:

- broad page architecture
- hierarchy and section sequence
- spacing rhythm and composition logic
- common interaction patterns
- motion categories and choreography
- scroll storytelling and transition grammar
- generic UI conventions

Replace or substantially redesign:

- logo, name, wordmark, and slogans
- exact written copy
- photographs, video, illustration, and iconography
- distinctive proprietary art direction
- unique branded characters or symbols
- factual claims, awards, testimonials, client logos, and prices
- exact color system and distinctive typography pairing

If a unique brand device is structurally important, abstract it into a new primitive. Examples:

- replace a branded circular emblem with a new geometric portal
- replace a signature product silhouette with new-brand media occupying the same depth layer
- replace a proprietary icon trail with typography, texture, or a different icon family

The goal is recognizable experiential kinship, not source confusion.

## 2. Replacement matrix

Create a matrix before final polish:

| Source role | Experience function | New-brand replacement | Fidelity retained | Originality change |
|---|---|---|---|---|

Evaluate every highly visible source element. Do not leave temporary source assets in the final build.

Copy replacement must preserve approximate rhythm where composition depends on it:

- similar line count, not identical wording
- similar hierarchy, not identical message
- similar density, not copied claims
- responsive line breaks tuned for the new font

## 3. Visual fidelity review

Compare at equivalent viewport sizes.

Review in this order:

1. section heights and order
2. dominant element scale
3. grid, gutters, and alignment
4. whitespace distribution
5. media crop and focal point
6. depth, overlap, and clipping
7. typography hierarchy
8. decorative detail

Use checkpoint screenshots for:

- page load
- settled hero
- transition boundaries
- midpoint of pinned scenes
- footer arrival

When something feels wrong, classify the mismatch before editing:

- geometry
- hierarchy
- rhythm
- layer order
- timing
- media direction
- brand replacement

Fix one class at a time.

## 4. Motion fidelity review

For each major sequence compare:

- element order
- direction of travel
- transform origin
- overlap
- acceleration and deceleration character
- stagger rhythm
- trigger position
- scroll coupling
- pin duration and release
- final resting state

Do not obsess over exact milliseconds before composition and sequence match. Perceived fidelity depends more on order, overlap, and easing character than tiny duration differences.

Check for accidental motion:

- every section fading upward identically
- excessive spring behavior absent from the reference
- smooth scrolling added without evidence
- parallax on static reference sections
- stagger applied to content that arrives as one block

## 5. Responsive review

Test at minimum:

- wide desktop
- standard laptop
- tablet portrait or equivalent
- narrow mobile

Check:

- nav transformation and menu operation
- hero line breaks and viewport fit
- pinned-section height and release
- text/media stacking order
- crop changes
- CTA tap size
- touch equivalents for hover
- horizontal overflow
- footer wrapping

Responsive fidelity means preserving hierarchy and narrative, not forcing desktop geometry into a narrow screen.

## 6. Production review

Run available lint, typecheck, tests, and production build.

Browser-check:

- first load and hard refresh
- route entry and return navigation
- resize across breakpoints
- scroll forward and backward
- rapid scroll through pinned scenes
- menu open while mid-scroll
- keyboard navigation
- reduced-motion mode
- console errors and warnings

Failure checklist:

- large empty gap after a pin
- jump when sticky releases
- clipped content from overflow ancestor
- flash of unanimated final state
- content remains invisible when animation fails
- duplicated ScrollTriggers
- jitter caused by competing smooth-scroll systems
- lost focus after overlay closes
- videos consuming resources offscreen
- mobile address bar causing unstable `100vh`

## 7. Acceptance report

Report:

```markdown
## Reference analyzed
- Source:
- Viewports/checkpoints:

## Experience system preserved
- Structure:
- Motion choreography:
- Scroll behavior:
- Interactions:
- Transition and layering logic:

## Identity replaced
- Brand/copy:
- Palette/type:
- Media/icons/graphics:

## Verification
- Build/lint/typecheck:
- Browser desktop:
- Browser mobile:
- Reduced motion:

## Known differences
- Difference:
  Reason:
  Impact:
```

Do not state “pixel perfect” or “exact” when evidence was incomplete. State what was observed, inferred, implemented, and verified.
