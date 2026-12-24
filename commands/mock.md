---
description: Phase 5. Mock and assets. The brief check runs first; Hadi approves the pictures.
---

# /smart-website:mock (gate 5)

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

## What it does
1. Cuts 20 percent, collects real photos and the logo, sends missing images to Codex in one batch, and builds the Home mock (with the reference beside it in the reference lane).
2. Runs the brief check on the copy first: Hadi never sees a mock whose copy failed it.
3. Hadi approves the mock and the rhythm strip as pictures.

## The gate it opens
`node scripts/gate.mjs done 5 --approved "<mock version>" --approved-quote "<his words>"`. Needs `mock-images`, `assets`, `brief-check-mock`, `approval`.

## How the receipts are made
`R` = `node scripts/run-skill.mjs`. Slash sub-skills use the three-step form (begin, run, finish with `--ran-by`). Scripts use `--exec`.

| Phase | Receipts (id: what makes it) |
| --- | --- |
| 5 | `mock-images` (council to Codex, one batch), `assets` (every card slot filled), `brief-check-mock` (`R smart-website brief-check-mock --id brief-check-mock --exec "node scripts/check-brief.mjs --src content --stage mock" --writes private/brief-check-mock.json`), `approval` (handoff receipt: `R --begin smart-website approval --id approval`, record the answered `mock-approval` card with `cards.mjs record`, then `R smart-website approval --id approval --writes private/cards/mock-approval.json`). Then run `gate.mjs done 5 --approved "<mock version>" --approved-quote "<his words>"`, which hashes `private/mocks/` (1440 and 390 required in scratch lane), `private/sbs/` (reference lane: per-section side-by-side at 1440 and 390), and `private/rhythm-strip.png`. A changed section order or count voids the approval. |

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| Brief check | `node scripts/check-brief.mjs --src content --stage mock` (receipt `brief-check-mock`) | Claude |
| Images, icons | council hand-off to Codex through `scripts/council-gate.mjs` (receipts `mock-images`, `assets`) | Codex on Hadi's PC |
| Mock pictures, side-by-side | `modules/design-mocks`, `modules/reference-clone/scripts/sbs.mjs` | Claude |
No Impeccable command runs in this phase.

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- `mock-approval`: the mock pictures (Home, 1440 and 390) with the reference beside them and the rhythm strip. Options: Approve these (Recommended) / Change something / Show another option.
- `codex-down` (only if the Codex seat is down): "Codex cannot make images. Use hand-built HTML mocks?" Yes (Recommended) / Wait.

## Procedure
Run `node scripts/gate.mjs check 5` first.
0. **Cut first:** remove 20 percent of the planned elements and log it in `private/CUT-LOG.md`. Then make `private/rhythm-strip.png` (one coloured block per section, in order, at the real surface colours).
1. Real client photos and logo first, listed in `private/ASSET-MANIFEST.json` (source, permission, alt text, focal point). **Every card in the section map gets a custom icon and image now** (each `cards` slot has a manifest row with a file); the Home build is blocked on missing slots. **Image generation is always handed to Codex through the council hand-off skill** (one batch, only for slots without a real photo); if the Codex seat is down, say so and ask Hadi once; do not generate images yourself.
2. Mocks (`modules/design-mocks`) via council to Codex into `private/mocks/`: Home first (the default): reference lane 1 Home mock; from scratch 2 variants of Home. The other pages are not mocked now. In `/smart-website:pages`, after Home is approved, a page whose layout truly differs (service, About, Contact) gets its own mock (phone composition too) before it is built; the rest reuse the approved design, tokens and components; desktop-only reference: also phone (390) compositions for Home. Base lane: populated screenshots in `private/populated/` instead.
3. Show Hadi the mocks as **images only** at 1440 and 390 (in the reference lane, with the reference beside them **section by section at 1440 and 390** in `private/sbs/` via `modules/reference-clone/scripts/sbs.mjs`), plus the rhythm strip picture. GATE: explicit yes for the mocks and the rhythm strip. Record the `approval` handoff receipt (`--begin smart-website approval --id approval`, record the answered `mock-approval` card, finish with `--writes private/cards/mock-approval.json`). The approved mocks lock the section map.
**Gate:** `node scripts/gate.mjs done 5 --approved "<mock version>" --approved-quote "<his words>"`.
