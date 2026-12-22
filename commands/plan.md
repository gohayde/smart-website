---
description: Phase 4. Sitemap, content JSON, section map, rhythm, content completeness. No build yet.
---

# /smart-website:plan (gate 4)

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

## What it does
1. Writes SCOPE.md, SITEMAP.json, the content JSON, SECTION-MAP.json (the mix of our style onto the reference) and RHYTHM.md. Home first: only Home is in scope; other pages wait in `private/later.md`.
2. Checks content completeness against `references/content-checklist.md`: does the site say what a visitor needs (who, what, proof, how to book, where, questions, trust)?
3. Every missing row becomes ONE card; nothing is invented to fill it.

## The gate it opens
`node scripts/gate.mjs done 4`. Needs `sitemap-builder`, `website-pass`, `rhythm`, `content-check` (base lane: `website-pass`, `slots-validated`, `content-check`) and a signed-off REQUIRED-SECTIONS.md that lists the sticky Book now and the Directions pin.

## Receipts it needs (moved from the SKILL.md table; the gate line above lists the 0.6.0 ids)
`R` = `node scripts/run-skill.mjs`. Slash sub-skills use the three-step form (begin, run, finish with `--ran-by`). Scripts use `--exec`.

| Phase | Receipts (id: what makes it) |
| --- | --- |
| 4 | `sitemap-builder`, `website-pass` (content JSON, `references/content-json-prompt.md`), `rhythm` (`R smart-website rhythm --id rhythm --exec "node scripts/check-cohesion.mjs rhythm" --reads RHYTHM.md`; the check only reads RHYTHM.md, and the gate fails if RHYTHM.md is edited after the check ran). `SECTION-MAP.json` rows carry `word_budget` and `elements`. Required-sections checklist signed off. |

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| Sitemap, content, section map | `modules/sitemap-builder`, `modules/website-pass`, `references/content-json-prompt.md` (instructions, no Impeccable) | Claude |
| Rhythm | `node scripts/check-cohesion.mjs rhythm` (receipt `rhythm`) | Claude |
| Content completeness | `node scripts/check-content.mjs` (receipt `content-check`, writes `private/content-check.json`) | Claude |
No Impeccable command runs in this phase.

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- One card per `missing` row of the content check: "The client has not told us X. Leave it out or ask him?" Options: Leave it out (Recommended) / Ask the client. A left-out row is logged in `private/content-na.json` with its reason.
- One card per assumption that is really needed: "The form does not say X. Use Y?" Approved ones go to `docs/approved-assumptions.json` and the handoff.
- `ready-to-build`: "Ready to build Home?" Go (Recommended) / Change something.

## The phase text (moved from SKILL.md 0.5.1, ids updated; the 0.6.0 notes below win where they differ)
Run `node scripts/gate.mjs check 4` first. No sitemap, no content and no section map means no build, ever.
1. Reference lane: `modules/reference-clone` measures and records the reference sections; from scratch: design the sections from `DIRECTION-BRIEF.md`; base lane: use the base sections.
2. Write `SCOPE.md` from the brief (pages, backend, main action, goals, what is out).
3. `modules/sitemap-builder` writes `SITEMAP.json` (Home, one page per service, About, Contact, privacy, 404). `modules/website-pass` writes `content/site.json` and `content/<slug>.json` for every page using the content JSON prompt in `references/content-json-prompt.md` (benefits first, structure chosen by niche, no styling, no emojis) and `references/copy-rules.md`. Service page: keyword H1, short intro, real sub-services, why choose us, areas served, `tel:` call link, local FAQs for real questions only; fewer than three verified 5-star reviews means no reviews section.
4. **Mix our style onto the reference:** write `SECTION-MAP.json` (`{ "routes": { "<slug>": [ { "section_id", "component", "variant", "source": "reference|base|new", "mobile" } ] } }`). Keep the reference sections that fit, change layouts where the content needs it, add new sections for content the reference has no place for, and set mobile behaviour. Every sitemap section needs a row. Our colours, fonts and radius from `DESIGN.md` apply to all.
5. **Cohesion files (`references/cohesion.md`):** write `RHYTHM.md` (one row per section, surfaces from `DESIGN.md`; run `node scripts/check-cohesion.mjs rhythm`), keep each section within the fluff budget (`elements` in the section-map row, max 4 without a reason), and sign off `private/REQUIRED-SECTIONS.md` (header, footer, reviews per `references/reviews-pattern.md`, FAQ, fees and hours, main action, any tool the brief asks for).
6. Summarise in one short message (facts, keyword, sitemap, section map highlights, fonts, backend, gaps) and ask "Ready to build?" Go (Recommended) / Change something.
**Gate:** `node scripts/gate.mjs done 4` (checks every page has content and every section is mapped).


## 0.6.0 additions (these win over the moved text)
- Home first is the default: the gate covers Home only until `gate.mjs pages-open`. Every other page is listed in `private/later.md` and is not linked from Home.
- `SECTION-MAP.json` rows also carry `visitor_question` (`what`, `trust`, `cost`, `book` or `other`); the order follows the visitor's questions, one idea per section, no section repeating another.
- `REQUIRED-SECTIONS.md` must contain the line `Sticky CTA: <label>` (the client's marketing action, for example "Book now" or "Get a quote"; floats on screen at all times on desktop and phone, including the top of the page; always required) and `Directions` (circular map-pin button for a business with a physical address, otherwise `Directions: n/a - <reason>`).
- `content/*.json` text is claim-checked later (`/smart-website:mock` runs `check-brief.mjs` before Hadi sees the mock).
