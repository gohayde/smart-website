# Base templates with content slots (page and section layout templates)

Why: quality comes from proven layouts, not improvised ones, so a site does not invent layouts each time. They fill a proven base. This is Hadi GHL "Custom Values" idea in code: named slots, a content JSON that fills them, and a layout the AI never changes. The premium feel comes from fonts, radius, colour and spacing chosen once, not from improvised sections. Slop comes from the model improvising layout.

## Folder contract (one per base, under `templates/`)
```
templates/index.json                 id, trades, score, populated screenshots, supported sections, qualified: true|false
templates/<base>/slots.schema.json   JSON schema: files, slots, types, required, maxWords/maxChars, list min/max, image aspect, requiredWhen
templates/<base>/SLOTS.md            human list of slots (generated from the schema)
templates/<base>/tokens/presets/<id>.css   at least 2 AA-verified presets: font files and weights, type and spacing scale, --radius-surface, --radius-control, colour roles and states, one swappable signature variant
templates/<base>/fixtures/           neutral content (max-length copy, sparse proof, min and max list sizes)
```
Slot files: `content/site.json` (shared business facts), `content/<slug>.json` per route. Presentation never lives in a slot.

## What a saved template contains (Astro)
A template is a copy of a qualified site's reusable parts: `src/components/sections/*.astro` (each takes typed props that match its slots), `src/components/ui/` (card, button, form step, accordion), `src/styles/tokens.css` and the presets, `slots.schema.json`, fixtures, `SECTION-MAP.json` and `RHYTHM.md` as the default order, and the page files that place sections in order. Cloning a template for a new client is: copy the folder, fill `content/*.json`, pick a preset, validate. Section variants are props (`variant="split"`), never a fork of the file. Clients on another stack are not saved as bases until migrated.

## Phase table for the base lane (replaces phases 3 to 6 of the standard lane)
| Step | What | Output | Gate |
| --- | --- | --- | --- |
| 1 | Pick a qualified base from `templates/index.json` for the trade. None qualified: use the standard lane. | chosen base id | none |
| 2 | Phase 2 research for this business (facts, competitors, photos). Reuse the base trade research, never its facts. | `docs/onboarding.json`, `PRODUCT.md` seeded from facts and the main action | none |
| 3 | Phase 3 B and D only (backend, missing facts), plus feature questions batched in one popup. | `SCOPE.md` | none |
| 4 | Fill content against `slots.schema.json` (website-pass slot-fill mode with the prompt in `references/content-json-prompt.md`), then run `node scripts/validate-slots.mjs --schema templates/<base>/slots.schema.json` (the phase 4 gate runs it for you and finds a base in the project or in the skill's own `templates/`). | `content/*.json`, validator passes | none |
| 5 (base) | Pick a token preset and one signature variant that fits the business real material; drop verified photos and logo by slot; build the preview; render the populated Home and one service page at 1440 and 390. | populated screenshots | **Hadi approves the populated screenshots** |
| 6 | Build is the fill; run the layer exit checks. | preview | none |
| 7 (base) | Audit script on every route plus the rubric on Home, one service page, Contact. Usually 1 to 2 rounds. | score file | exit rules |
| 8 to 9 | Standard finish and handoff. | handoff | Hadi final look |
Escalate to the standard lane if a page, media or slot need falls outside the base, and say so.

**Gates for this lane (v0.5.0, `gate.mjs` knows it):** with `--lane base`, phase 3 needs `impeccable-init` and `private/BASE.json`; phase 4 runs `validate-slots.mjs` against `templates/<base>/slots.schema.json` itself and needs the `website-pass` and `slots-validated` receipts; phase 5 needs `approval` of `private/populated/` (Hadi's yes in his own words, stored with the screenshot hashes); phase 6 needs `build` and `lint-tokens`. No style sheet, mocks, per-page shape or section map. `templates/index.json` lists qualified bases; **none is qualified yet**, so the base lane cannot start until the first base passes the qualification checks below (build it from the first finished site).

## Slot rules
- Slots are typed and bounded (headline max 8 words, sub max 22, image ratio, list min and max). The validator fails before build with the file and slot name.
- A section can be turned off; it is never reordered by AI. A reorder is a tested variant of the base.
- Fill is checked in rendered fixtures at 390 and 1440 (maximum-length copy, sparse proof, min and max items), not by word limits alone.
- Media: keep a slot-to-asset manifest (provenance, usage permission, alt text, focal point). Place verified client assets directly; generate only unresolved slots, in one batch. If a real person, premises or result cannot be shown, use the base tested fallback variant.

## Keeping it premium and not templated-looking
- Distinctive fonts, one radius pair, a restrained palette, generous spacing, real photography. Pick the signature variant from the business real material (a place, a method, a proof), not at random.
- No generic stock; avoid the identical three-card default (cards need different sizes or an editorial rhythm).

## Qualification (a base is only a base after this)
Export is a promotion step. A site qualifies when: it scored 8 or more with Distinction 8 or more; it builds in a clean folder from the neutral fixtures; a residue scan finds no old client names, phones, addresses, tracking IDs or keys; every advertised preset and variant passes the audit script and contrast; screenshots are stored; `slots.schema.json` and the validator pass. Until then it is a normal project, not a base.
