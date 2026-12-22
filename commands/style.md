---
description: Phase 3. Init, look, style sheet and DESIGN.md. Hadi approves the style sheet picture.
---

# /smart-website:style (gate 3)

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

## What it does
1. Runs `/impeccable init` and `shape` (site level), asks the look questions as cards, and builds the style sheet as one picture.
2. Hadi approves the picture; then `/impeccable document` writes DESIGN.md from it, kept forever.
3. No page is built here, and `delight`, `animate` and the other pass commands are refused at this stage.

## The gate it opens
`node scripts/gate.mjs done 3 --approved "<style sheet version>" --approved-quote "<his words>"` (the base lane has no phase 3 approval). Needs `impeccable-init-style`, `impeccable-shape-site`, `style-sheet-image`, `impeccable-document-style`.

## Receipts it needs (moved from the SKILL.md table; the gate line above lists the 0.6.0 ids)
`R` = `node scripts/run-skill.mjs`. Slash sub-skills use the three-step form (begin, run, finish with `--ran-by`). Scripts use `--exec`.

| Phase | Receipts (id: what makes it) |
| --- | --- |
| 3 | In this order: `impeccable-init-style` (PRODUCT.md), `impeccable-shape-site` (private/SHAPE-site.md), `style-sheet-image` (picture of tokens, every button fill and state, chips, cards, form step, header, footer, motion timings), `impeccable-document-style` (DESIGN.md with a `tokens:` frontmatter, the source of truth). Ban list, radius pair and hex-outside-tokens are checked by `lint-tokens`. Approval: `done 3 --approved "<version>" --approved-quote "<his words>"` stores the picture hash (base lane has no phase 3 approval). |

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| Product context | `/impeccable init` (receipt `impeccable-init-style`) | Gemini (fallback chain applies) |
| Site brief | `/impeccable shape` (receipt `impeccable-shape-site`) | Gemini |
| Style sheet picture | `references/style-sheet.md`; one blind council direction | Claude builds, Codex only for missing images |
| Design system file | `/impeccable document` (receipt `impeccable-document-style`) | Gemini |
Each runs through the three-step wrapper with `--ran-by <gemini|codex|claude>`.

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- `hero-look` (from-scratch lane): three real hero options A, B, C as pictures; Hadi picks by looking. Reference lane: `light-dark-accent`, one card.
- `backend`: "Where should the enquiry go?" WhatsApp with the form answers prefilled (Recommended) / GHL / Digital Home.
- One card per feature idea (2 to 4 ideas that fit the trade, plus each row of `references/principles-library.md`), each with a recommendation. Never a batched list.
- One card per real gap (phone, address, hours, prices, photos, booking target), only if no file answers it.
- `style-sheet-approval`: the style sheet picture. Options: Approve this version (Recommended) / Change something / Show me another direction.

## The phase text (moved from SKILL.md 0.5.1, ids updated; the 0.6.0 notes below win where they differ)
Run `node scripts/gate.mjs check 3` first.
1. `/impeccable init` on `brief.md` writes `PRODUCT.md` (receipt `impeccable-init-style`). Then `/impeccable shape` (receipt `impeccable-shape-site`). Pick the mode by what the visitor came to do: Persuade (leads and sales, usual for clinics and services), Experience, Operate, Read.
2. **Look and backend popups.** (A) From-scratch lane: three real hero options A, B, C as static HTML rendered to screenshots at 1440 and 390; reference lane: only light, dark or mixed, and accent. Hadi picks by looking. (B) Backend and the one main action: WhatsApp with the form answers prefilled in the chat (default, no server), GHL, or Digital Home (contracts in `references/stack-and-state.md`). (C) Feature ideas: 2 to 4 interactive ideas that fit the trade plus every row of `references/principles-library.md`, one card at a time, each with its own recommended option, each with a recommendation; save answers to `brief.md`. (D) Only real gaps (phone, address, hours, prices, photos, booking target).
3. **Style sheet** per `references/style-sheet.md` (brand kit and everything else on one page, including the five surfaces, one grid and spacing scale, one card component and every component state; one blind council direction for fresh eyes; real photos and logo in first). Show Hadi the **picture**. GATE: his explicit yes.
4. `/impeccable document` writes `DESIGN.md` from the approved style sheet. It is kept forever; later work only updates it.
**Gate:** `node scripts/gate.mjs done 3 --approved "<style sheet version>" --approved-quote "<his words>"`.
