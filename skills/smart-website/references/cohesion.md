# Cohesion (the main gap found on the Dr Ranen Rambrij build, 2026-12-21)

Why: a site can follow the reference and still feel like separate pieces. Boxes butted against bands with a different background, the FAQ and CTA used another dark than the rest, hero items and cards each followed their own alignment, one accordion item looked wrong because only the default state was checked, and Hadi had to say "remove the BS". These rules make the same mistake impossible to repeat. They are checked by scripts, not by memory.

## A. Rhythm and surfaces (phase 3 and 4)
1. **Surface tokens only (flexible per brand).** `DESIGN.md` `tokens:` defines at least THREE `--s-<name>` surfaces tailored to the brand (for example `--s-ink`, `--s-sun`, `--s-paper`, or `--s-purple`, `--s-orange`, `--s-paper`), each with `--s-<name>-text`, `--s-<name>-muted`, `--s-<name>-border`, and `--s-<name>-accent`, plus a `default-surface: <name>` key naming the default page surface. The legacy five names (`--s-dark`, `--s-light`, `--s-tint`, `--s-band`, `--s-image`) and legacy `colors:` schemas remain accepted so clinical-calm builds keep working unchanged. Section CSS never contains a raw hex colour outside `:root` / `@theme`. `node scripts/check-cohesion.mjs tokens` fails the build step if it does.
2. **`RHYTHM.md`** (phase 4, next to `SECTION-MAP.json`): a table `| page | section_id | surface | note |` with one row for every section of every page, including header and footer. Rules (checked by `check-cohesion.mjs rhythm` and `check-rhythm.mjs`):
   - Every surface in `RHYTHM.md` and `SECTION-MAP.json` must be one of the surfaces defined in `DESIGN.md`.
   - No two adjacent sections share the same dark non-default surface (and in legacy five-surface mode, no two `dark` sections touch).
   - If a `band` surface is used, it sits between contrasting sections — never two bands touching and never at the page edge.
   - Opening and closing surface is a project choice written in `RHYTHM.md` as `Rhythm edges: open <name>, close <name>` (default free); `check-rhythm.mjs` enforces only what is declared.
   - Every section in `SECTION-MAP.json` has a row.
3. **Picture first.** Make `private/rhythm-strip.png`: one coloured block per section in order, labelled with the section name, at the real surface colours. Hadi approves this picture with the mocks (phase 5). He never reads `RHYTHM.md`.
4. **Reference rhythm.** In the reference lane `BREAKDOWN.md` has a "Rhythm" part: the reference's surface order and the exact band colour it uses where. Copy the logic, not only the look.

## B. One system for layout and components (phase 3 style sheet, phase 6 build)
5. **One grid and spacing scale:** one container width (`--container`), 12 columns, four vertical spacing steps (`--space-1` to `--space-4`). Every section uses them. Hero items, cards and images align to the same columns.
6. **One card component:** fixed image ratio, icon slot, title, two lines of text, one action. It is reused for conditions, treatments, steps and anything else card-shaped. Cards may stagger only by one shared offset token. A new card shape is added to the style sheet and `DESIGN.md` first.
7. **States are part of the component.** Hover, focus, open and active for accordion, card, button and every form step are designed in the style sheet and screenshotted by `audit-page.mjs --states` (includes the last accordion item open). Phase 7 does not pass without state screenshots.

## C. Less fluff (phase 4 and 5)
8. **Fluff budget per section:** one headline, one supporting line, one proof, one action. Extra elements need a written `extra_reason` in the section-map row. `SECTION-MAP.json` rows list `elements`; `check-cohesion.mjs fluff` fails above four without a reason.
9. **Cut-first pass.** Before the first mock, remove 20 percent of the planned elements (pills, extra paragraphs, decorative bars, third cards that repeat the first two). Write what was cut in `private/CUT-LOG.md`. Hadi should never be the one to say "remove the BS".

## D. Reference fidelity (phase 2, 5 and 7)
10. **Keep / change / drop.** `BREAKDOWN.md` lists every reference section with one line: keep, change or drop, and why in words Hadi can read in one line (he sees this line next to the picture, not the file).
11. **Section by section side by side.** In phase 5 and in every score round, put reference and build in one frame for each section at 1440 and 390 (`node scripts/audit-page.mjs ... --sections` captures the build sections; `modules/reference-clone/scripts/sbs.mjs` pairs them). Score alignment, gap between heading and content, card size and image crop for every section. A scattered hero must be caught here, not by Hadi.

## E. Scope and required content (phase 0, 4, 5)
12. **Stack declared once** (phase 0): `AGENTS.md` has a `Stack:` line. Default is `astro-static` (since 2026-12-21). Phase 0 reads the existing repo first and the declared line must match `package.json` (`gate.mjs` fails on a mismatch). A project already on another stack keeps it unless Hadi decides to migrate. Never assume the default silently. See `references/stack-and-state.md`.
13. **Required-sections checklist** (phase 4, `private/REQUIRED-SECTIONS.md`): header, footer, reviews (video plus text cards), FAQ, fees and hours, main action, and any tool the brief asks for (for example a "See my problem" selector). Every line is ticked or marked out with a reason, then the file ends with `Signed off: yes`. The gate fails without it.
14. **Reviews pattern** built in: see `references/reviews-pattern.md`.
15. **Assets for every card** (phase 5): each card in `SECTION-MAP.json` is listed in the row's `cards` array (`[{"slot": "home-conditions-neck"}]`). Each slot gets a custom icon and image before build (real photo first, else one Codex batch via council), recorded in `private/ASSET-MANIFEST.json` with `slot`, `file`, `source`, `alt`. Phase 5 does not close, and the Home build does not start, while a card slot is missing or `blocked`.

## F. Process
16. **Council fit check** (phase 0): confirm which seats really work on this PC before promising a hand-off. Write `Council seats: codex ok, gemini missing` (or whatever is true) in `WORKFLOW.md`. Do not plan a hand-off to a missing seat; use the fallback and tell Hadi once.
17. **Preview checks on every push:** `node scripts/preview-check.mjs --urls <preview urls>` runs the cohesion checks and the audit Floor checks (overflow at 320, 390, 820 and 1440, console errors, focus order, reduced motion, state screenshots, section screenshots). The `push-everything` module calls it before every push.
18. **Cohesion score** in the rubric: colour rhythm, spacing, type, card consistency and state coverage, each 0 to 10 with screenshot evidence; ship threshold 8 each. Format in `references/scoring-rubric.md`; the phase 7 gate reads it.

## Added 2026-12-21 (after Hadi's feedback)
19. **Big business-name wordmark** closes every site: the footer ends with the name set very large in the display font, no divider after it. Required footer element.
20. **Wording:** never "Pages" in footer or nav; "Quick links". See `references/wording-rules.md`.
21. **Dark text on light brand colours:** `scripts/check-rhythm.mjs` fails near-white text on a light surface.
22. **Background art is an asset** with its own slot in `ASSET-MANIFEST.json`.
23. **Card stagger direction** recorded from the reference and copied.
24. **Interactive 3D** is offered as a default idea for body, product or place topics.
All lessons with checks: `references/build-lessons.md`.

## Where each rule runs
| Phase | Rules |
| --- | --- |
| 0 | 12, 16 |
| 2 | 4, 10 |
| 3 | 1, 5, 6, 7 (style sheet and `DESIGN.md`) |
| 4 | 2, 8, 13, 14 |
| 5 | 3, 9, 11, 15 |
| 6 | 1 (tokens check), 5, 6, 7 |
| 7 | 11, 18, state screenshots |
| every push | 17 |
