# The style sheet (one page, logged forever)

Why: Hadi likes the style sheet and wants it to cover everything, so no later page has to invent a button, a card or a motion. It is built once, approved as a picture, then frozen into `DESIGN.md` (written with `/impeccable document`) and never lost.

File: `private/style-sheet.html` (open in Chrome; screenshot saved as `private/style-sheet.png` at 1440 and 390). It is built from `brief.md` + `PRODUCT.md`.

## It must show, every time
- **Colour:** every colour with role, hex, name, and the AA contrast of each text pair; the soft tint; dark and light surfaces.
- **Type:** both fonts with real headline and body samples in the client language(s) (Arabic too if used); the full scale (display, H1 to H4, body, small, label) with sizes, line heights, weights, tracking.
- **Shape and space:** radius pair (`--radius-surface`, `--radius-control`), spacing scale, container width, grid and gutters, borders, shadows.
- **Buttons:** primary, secondary, ghost, link; every state (default, hover, focus, active, disabled, loading); the sticky mobile CTA. Button text is a marketing action (see CTA rule), never a channel name.
- **Cards and surfaces:** service card, proof/review card, stat, team, pricing or package, FAQ item, call-to-action band.
- **Icons:** the icon system matching the chosen archetype (`private/LOOK.json`) — Phosphor weight, size, and icon-in-circle treatment for calm/minimal looks, or the cohesive custom illustrated icon style (`scripts/sheet.mjs`) for loud/brand-led looks (`electric-loud`, `bright-playful`).
- **Forms:** the one-question-at-a-time form (progress bar on top, step, error, inline thank-you), plus input, textarea, select, checkbox, radio, validation messages.
- **Navigation:** header (desktop, scrolled, mobile menu open, plus phone button where the trade calls for it), footer, breadcrumbs, language switch if any.
- **Imagery:** image direction matching the archetype (real photography, full-bleed illustration, or mascot + custom icons), crops and ratios, overlays, how visuals sit in a card, hero media treatment, fallback when a real photo is missing.
- **Motion:** page-load sequence, scroll reveal, stagger, hover, accordion, marquee or counter if used, with timings and easing; reduced-motion behaviour. Show them live in the HTML (hover/scroll), plus a stills strip in the PNG.
- **Voice sample:** headline, sub line, button labels, and one short paragraph in the real tone (`calm` or `loud`).

- **Surfaces:** at least THREE defined `--s-<name>` surfaces named for the brand (for example `--s-ink`, `--s-sun`, `--s-paper`, or `--s-purple`, `--s-orange`, `--s-paper`; the legacy five names `--s-dark`, `--s-light`, `--s-tint`, `--s-band`, `--s-image` remain accepted for clinical/editorial sites), each with `--s-<name>-text`, `--s-<name>-muted`, `--s-<name>-border`, and `--s-<name>-accent`, plus `default-surface: <name>` marking the default page surface. Show them as stacked strips in a legal rhythm with AA-checked text contrast.
- **One grid:** container width, 12 columns, four vertical spacing steps, drawn as an overlay on one sample page.
- **One card:** the single card component (fixed image ratio, icon slot, title, two lines, one action) in every use, with the shared stagger offset token.
- **States:** hover, focus, open and active for accordion (first and last item), cards, buttons and each form step.

## Rules
- Built from tokens only; `DESIGN.md` is written from it (colours, fonts, scale, radius pair, button, card and motion rules) and logged by `gate.mjs done 3`.
- If Hadi dislikes any item, fix it here once; every page inherits the fix.
- Reference lane: show the reference's equivalent item next to ours so the mix is visible.
- Any later new component is added to this sheet and `DESIGN.md` first.
