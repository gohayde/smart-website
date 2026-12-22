---
description: The Impeccable pass on Home: nine commands, each PROPOSES a patch and a before/after picture; Hadi decides each by card. Part of gate 7.
---

# /smart-website:pass (gate 7, with :pass)

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

## What it does
1. Runs the nine Impeccable commands in a fixed order on Home only: typeset, layout, colorize, animate, delight, distill, adapt (phone), optimize, polish.
2. Each command only writes a patch and a before/after picture; it applies nothing. The wrapper refuses a receipt if source files changed.
3. Then one card per proposal (apply, skip, change). Only applied patches are committed. The receipts record applied and skipped.

## The gate it opens
Part of `node scripts/gate.mjs done 7`. Needs the nine `impeccable-<command>-pass` receipts (each with `.patch`, `-before.png`, `-after.png`) in order, plus `pass-decisions`. The phone review (`adapt`) must be done before client sign-off, not after.

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| 0. Before | critique, detect, audit receipts (`/smart-website:score`); `brief-check-prepass` | Gemini; Claude |
| 1-9 | `/impeccable typeset`, `layout`, `colorize`, `animate`, `delight`, `distill`, `adapt`, `optimize`, `polish` (receipts `impeccable-<command>-pass`) | Gemini (fallback chain from `:setup`); each receipt records `--ran-by` |
| Decisions | `node scripts/cards.mjs decision --cmd <name> --decision apply|skip|change --card <id>`, then `node scripts/cards.mjs check-pass` (receipt `pass-decisions`) | Claude records Hadi's card answers |
| Apply | `git apply private/pass/<name>.patch` for applied ones only, then `npm run build` and `lint-tokens` | Claude |
Optional extras `bolder`, `quieter`, `overdrive` run only when a critique card named them and Hadi picked them (`private/cards/impeccable-<command>-pass-use.json`); without that card the receipt is refused.

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- One card per proposal, in the fixed order, each showing the before/after picture: "<command>: <what it proposes in one line>. Apply it?" Options: Apply it (Recommended when it clearly helps) / Skip it / Change it (then say how, in your own words).
- `optimize` and `polish` ask a card only when the diff shows a visible change; otherwise they are applied and logged in one line.
- A command held for a later pass (for example typeset and adapt for the phone pass) is written under `## Held` in `WORKFLOW.md`; `/smart-website:status` lists it until it is done or dropped.

## The nine steps (propose-only)
For each command, in this order: `begin` the receipt, run the command so it writes `private/pass/<name>.patch`, `private/pass/<name>-before.png` and `private/pass/<name>-after.png` (the pictures are Playwright screenshots of Home with and without the patch, at 1440 and 390), finish the receipt with those three files in `--writes` and `--ran-by`. The wrapper compares the digest of `src/`, `public/` and `content/` at begin and finish; a pass that changed them is refused.
1. typeset 2. layout 3. colorize 4. animate 5. delight 6. distill 7. adapt (phone) 8. optimize (speed; picture only if a visible change) 9. polish.
Rules: Home only; inner pages never get their own redesign; copy commands (`delight`) may reword but may not add a claim, so run `check-brief.mjs` again after applying any copy change.
