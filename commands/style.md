---
description: Phase 3. Init, look archetype, style sheet, DESIGN.md and distance check. Hadi approves the look card and style sheet picture.
---

# /smart-website:style (gate 3)

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

**Core rule:** the look is chosen per trade and per client; never reuse the previous project's fonts and palette unless the client asked for a sibling (`private/LOOK.json` `"sameFamily": true` with Hadi's recorded card and quote). Calm/restrained belongs to clinical and editorial archetypes (`clinical-calm`, `editorial-warm`, `rustic-craft`, `modern-minimal`, `luxury-dark`); loud, brand-led trade looks (`electric-loud`, `industrial-bold`, `bright-playful`) are first-class citizens.

## What it does
1. Runs `/impeccable init` and `shape` (site level), asks the `look` archetype card FIRST (from `references/looks.json`, before any fonts or colours), records `private/LOOK.json`, then shows three hero options from three DIFFERENT archetypes/hero shapes and builds the style sheet as one picture.
2. Hadi approves the picture; then `/impeccable document` writes `DESIGN.md` from it (defining at least THREE `--s-<name>` surfaces with `-text`, `-muted`, `-border`, `-accent` and a `default-surface:` key; legacy five surface names stay accepted for clinical-calm builds) and `check-distinct.mjs` verifies the look differs on at least 3 of 5 axes from earlier builds.
3. No page is built here, and `delight`, `animate` and the other pass commands are refused at this stage.

## The gate it opens
`node scripts/gate.mjs done 3 --approved "<style sheet version>" --approved-quote "<his words>"` (the base lane has no phase 3 approval). Needs `impeccable-init-style`, `impeccable-shape-site`, `style-sheet-image`, `impeccable-document-style`, `look-distinct`, and `private/LOOK.json`.

## How the receipts are made
`R` = `node scripts/run-skill.mjs`. Slash sub-skills use the three-step form (begin, run, finish with `--ran-by`). Scripts use `--exec`.

| Phase | Receipts (id: what makes it) |
| --- | --- |
| 3 | In this order: `impeccable-init-style` (PRODUCT.md), `impeccable-shape-site` (private/SHAPE-site.md), `style-sheet-image` (picture of tokens, at least 3 `--s-<name>` surfaces, every button fill and state, chips, cards, form step, header, footer, motion timings), `impeccable-document-style` (DESIGN.md with a `tokens:` frontmatter and `default-surface:`, the source of truth), `look-distinct` (`R smart-website look-distinct --id look-distinct --exec "node scripts/check-distinct.mjs" --reads DESIGN.md,private/LOOK.json --writes docs/previous-looks.json`). Ban list, radius pair and hex-outside-tokens are checked by `lint-tokens`. Approval: `done 3 --approved "<version>" --approved-quote "<his words>"` stores the picture hash (base lane has no phase 3 approval). |

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| Product context | `/impeccable init` (receipt `impeccable-init-style`) | Gemini (fallback chain applies) |
| Look archetype | Pick 3 trade-fitting archetypes from `references/looks.json`, ask ONE `look` card, record `private/LOOK.json` (`node scripts/cards.mjs look --archetype <id> --card look ...`) | Claude |
| Site brief | `/impeccable shape` (receipt `impeccable-shape-site`) | Gemini |
| Style sheet picture | `references/style-sheet.md` + `modules/brand-kit/MODULE.md`; one blind council direction | Claude builds, Codex only for missing images/illustrations/icons |
| Design system file | `/impeccable document` (receipt `impeccable-document-style`) | Gemini |
| Distance check | `node scripts/check-distinct.mjs` (receipt `look-distinct`, appends to `docs/previous-looks.json`) | Claude |
Each Impeccable command runs through the three-step wrapper with `--ran-by <gemini|codex|claude>`.

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- `look` (FIRST card, BEFORE any hero options, fonts or colours): "Which visual look fits this trade best?" 3 options chosen from `references/looks.json` archetypes that fit the trade (for example for an electrician: Electric Loud (Recommended) / Industrial Bold / Modern Minimal; for a chiropractor: Clinical Calm (Recommended) / Editorial Warm / Modern Minimal), my pick first and marked `(Recommended)`, one consequence line each. Record the answer with `node scripts/cards.mjs record --id look ...`, then write `private/LOOK.json` with `node scripts/cards.mjs look --archetype <id> --card look --accent-hue <hue|hex> --radius <0|small|large|pill> --hero-shape <shape>`.
- `hero-look` (from-scratch lane): three real hero options A, B, C as pictures built from three DIFFERENT archetypes and hero shapes (for example full-bleed illustration vs full-bleed photo vs asymmetric or centered-type; never three minor colour swaps of the same layout). Hadi picks by looking. Reference lane: `light-dark-accent`, one card.
- `same-family` (ONLY if `check-distinct.mjs` flags fewer than 3 differing axes from an earlier build and the client genuinely wants a sibling look): "This look is close to <previous project>. Keep it as a sibling site or switch direction?" Options: Switch direction (Recommended) :: change at least 3 axes so it stands alone | Keep as sibling site :: record the reason on private/LOOK.json. If Hadi approves keeping it as a sibling, run `node scripts/cards.mjs same-family --card same-family --reason "<why>" --quote "<his words>"`.
- `backend`: "Where should the enquiry go?" WhatsApp with the form answers prefilled (Recommended) / GHL / Digital Home.
- One card per feature idea (2 to 4 ideas that fit the trade, plus each row of `references/principles-library.md`), each with a recommendation. Never a batched list.
- One card per real gap (phone, address, hours, prices, photos, booking target), only if no file answers it.
- `style-sheet-approval`: the style sheet picture. Options: Approve this version (Recommended) / Change something / Show me another direction.

## Procedure
Run `node scripts/gate.mjs check 3` first.
1. `/impeccable init` on `brief.md` writes `PRODUCT.md` (receipt `impeccable-init-style`).
2. **Choose the look archetype BEFORE fonts and colours.** Read `references/looks.json`, select 3 archetypes that fit the client's trade (never defaulting to the previous project's archetype), and ask ONE `look` card. Record the answer and run `node scripts/cards.mjs look --archetype <id> --card look ...` to write `private/LOOK.json`. Then run `/impeccable shape` (receipt `impeccable-shape-site`) anchored to the chosen archetype and tone (`calm` or `loud`). Pick the mode by what the visitor came to do: Persuade (leads and sales, usual for clinics and trades), Experience, Operate, Read.
3. **Hero options and setup cards.** (A) From-scratch lane: build three real hero options A, B, C as static HTML rendered to screenshots at 1440 and 390 from three DIFFERENT archetypes and hero shapes (chosen from `references/looks.json`), with the chosen archetype as option A; reference lane: surface palette and accent card. Hadi picks by looking. Update `private/LOOK.json` (`cards.mjs look`) if Hadi picks a different archetype or hero shape from A/B/C. (B) Backend and the one main action: WhatsApp with the form answers prefilled in the chat (default, no server), GHL, or Digital Home (contracts in `references/stack-and-state.md`). (C) Feature ideas: 2 to 4 interactive ideas that fit the trade plus every row of `references/principles-library.md`, one card at a time, each with its own recommended option; save answers to `brief.md`. (D) Only real gaps (phone, address, hours, prices, photos, booking target).
4. **Style sheet** per `references/style-sheet.md` and `modules/brand-kit/MODULE.md` (archetype-based presets: brand kit and everything else on one page, including at least THREE `--s-<name>` surfaces tailored to the brand with `-text`, `-muted`, `-border`, `-accent` and a `default-surface:` key, one grid and spacing scale, one card component, icons matching the archetype, and every component state; one blind council direction for fresh eyes; real photos and logo in first). Show Hadi the **picture**. GATE: his explicit yes.
5. `/impeccable document` writes `DESIGN.md` from the approved style sheet (with frontmatter `tokens:` defining the surfaces and `default-surface:`). It is kept forever; later work only updates it.
6. **Distance check:** run `node scripts/run-skill.mjs smart-website look-distinct --id look-distinct --exec "node scripts/check-distinct.mjs" --reads DESIGN.md,private/LOOK.json --writes docs/previous-looks.json`. It fails if fewer than 3 of 5 axes (display font class, accent hue >= 60 deg, neutral temperature, radius step, hero shape) differ from any entry in `references/builds-registry.json` or `docs/previous-looks.json` (unless `sameFamily: true` is recorded via `cards.mjs same-family`). On success it appends to `docs/previous-looks.json` and prints the registry line to add to the skill in 0.6.2.
**Gate:** `node scripts/gate.mjs done 3 --approved "<style sheet version>" --approved-quote "<his words>"`.
