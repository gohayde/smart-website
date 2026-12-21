# Build lessons (from the Dr Ranen Rambrij build, 2026-12). Every item has a check or a rule; read before phase 6.

**Defaults, not laws.** Items about the footer look, button frames, accent colour use and surface order were that client's decisions. Treat them as defaults: a project's own `DESIGN.md` and `RHYTHM.md` win, and the linters enforce only what the project declares.

## Audit and content
- **Mobile Home length:** review the phone page for length. Show the first six cards only on phone when a grid has more than six, with a clear "See all" action.
- **Contrast on light tints:** light teal text on white failed at 1.8:1. Text on light surfaces uses the dark ink token. `scripts/check-rhythm.mjs` fails near-white text on a light surface; `audit-page.mjs` measures AA.
- **Marquees:** need a pause control and a `prefers-reduced-motion` rule (static row).
- **Orphans:** `text-wrap: pretty` on paragraphs, `text-wrap: balance` on headings.
- **Dark surfaces:** set every text colour explicitly on dark sections (surface tokens carry `--s-dark-text`); inherited ink made text invisible.
- **Footer:** one clean row of columns with a short fading underline per heading, a legal line, and the business name in large display type at the very bottom (no divider after it). Remove duplicate address, phone or hours blocks. Footer is a required element in `REQUIRED-SECTIONS.md`.
- **Socials:** take them from the client's own link-in-bio page; never guess handles; leave out a network with no confirmed page.
- **Link text:** "Quick links" and "Conditions"; one underline style site-wide (`references/wording-rules.md`).

## Buttons, components, art
- No white outline frames on solid buttons; fills limited to the approved list in the style sheet; no floating button that overlaps the footer. `scripts/check-buttons.mjs` compares computed height, radius, padding and label case of every button, and the fills.
- **Accent rule:** if the brief says "coral only on Book now", run `check-buttons.mjs --accent <hex> --only "<selector>"`; it fails on the accent anywhere else.
- **Dark text on light brand colours:** on a light accent panel (mint, lime) use the dark ink token.
- **Card stagger:** record the reference's direction (for example lowest left, highest right) in `BREAKDOWN.md` and copy it.
- **Background art is an asset:** sections shown on an image or texture in the reference get a background slot in `ASSET-MANIFEST.json`, not a flat colour. Check a pale generated background in place (contrast of the real render) and ask for a richer one if it vanishes.
- **FAQ markers:** draw plus and minus in CSS (two bars), not with text characters, so they centre. FAQ open-state colours come from `BREAKDOWN.md`.
- **SVG dash animations** render unreliably with non-uniform scaling; use opacity or clip-path reveals for arrows.
- **3D:** lazy-load, flat fallback image, keyboard access, no autoplay motion under reduced motion, test the frame rate on a real phone. For body, product or place topics, offer a clickable 3D object in the feature questions (`references/principles-library.md`).
- **Section header pattern:** one pattern (chip, title, one line) for every section unless the reference differs and Hadi approved it. Record the reference's gap between a band and the next panel and copy it.

## Process
- One skill folder live: never keep two versions (g2, g3) side by side; the plugin is installed from the repo and updated with a version bump.
- Preview servers start detached (see SKILL.md for Linux, Mac and Windows) and are re-checked before screenshots.
- Remote Control sessions stop after each Codex report (`stop_remote_control`).
