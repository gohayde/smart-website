---
description: After Hadi approves Home with the client's feedback in hand: build every other page from the same design, structure, tokens and components.
---

# /smart-website:pages

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

## What it does
1. Opens the rest of the site (`gate.mjs pages-open` writes `Scope: full` and reopens gates 4, 6, 7, 8 and 9 for the NEW pages only; gate 5, the Home mocks, stays closed: the other pages reuse the approved design; Home's `:pass` is recorded complete by `private/pass/decisions-check.json` (`ok: true`) and Home receipts stay valid).
2. Builds each remaining page from the extract output: same design, structure, tokens and components. Inner pages never get their own redesign and never run the pass; gates 6-9 for the new pages do not re-demand the nine `:pass` receipts or their order, but still require `private/pass/decisions-check.json` (`ok: true`).
3. Every page passes plan, score, finish and the link and brief checks before handoff.

## The gate it opens
`node scripts/gate.mjs pages-open --approved-quote "<his words>" --feedback "<the client's feedback on Home>"` first; then gates 4, 6, 7, 8 and 9 for the new pages.

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| Open | `node scripts/gate.mjs pages-open ...` | Claude |
| Content, section map | `/smart-website:plan` for the new pages (content check, brief check) | Claude |
| Build each page | `/impeccable craft` or `design` with the extract output (receipt `impeccable-design-pages`), new layouts get `impeccable-shape-<layout>` | Gemini |
| Tokens | `/impeccable extract` only if Home tokens changed | Gemini |
| Score, finish | `/smart-website:score` (no pass), `/smart-website:finish`, `/smart-website:handoff` | as in those commands |
Pages not built yet stay in `private/later.md` and are not linked (`check-links.mjs` fails otherwise).

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- `home-approved`: "Is Home approved with the client's feedback in hand?" Yes, open the other pages (Recommended once feedback is in) / Not yet, wait for the client. A yes in his own words counts; "don't do anything" is a hold.
- One card per page whose content the form never covered (see :plan).
