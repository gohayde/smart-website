---
description: The Impeccable pass on Home: nine commands, each PROPOSES a patch and a before/after picture; Hadi decides each by card. Part of gate 7.
---

# /smart-website:pass (gate 7, with :pass)

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

## What it does
1. Runs the nine Impeccable commands in a fixed order on Home only: typeset, layout, colorize, animate, delight, distill, adapt (phone), optimize, polish.
2. Each command is run by `node scripts/run-impeccable.mjs --cmd <name> --stage pass`. It picks the runner itself (Gemini, else the one recorded fallback), runs the command in a THROWAWAY COPY of the project, builds it before and after, takes the pictures at 1440 and 390 and writes the patch. The project is never touched, and the receipt's `ranBy` is set by the script, not typed by the agent.
3. Then one card per proposal (apply, skip, change). Only applied patches are committed. The receipts record applied and skipped.

## The gate it opens
Part of `node scripts/gate.mjs done 7`. Needs the nine `impeccable-<command>-pass` receipts (each with `.patch`, `-before.png`, `-after.png`) in order, plus `pass-decisions`. The phone review (`adapt`) must be done before client sign-off, not after.

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| 0. Before | critique, detect, audit receipts (`/smart-website:score`); `brief-check-prepass` | Gemini; Claude |
| 1-9 | `node scripts/run-impeccable.mjs --cmd typeset --stage pass`, then `layout`, `colorize`, `animate`, `delight`, `distill`, `adapt`, `optimize`, `polish` (receipts `impeccable-<command>-pass`) | the script runs the recorded runner: Gemini, else the :setup fallback (if that is Claude the script prints the steps and exits 3) |
| Decisions | Record each proposal card with `--cmd <name>` when shown (`node scripts/cards.mjs record --id <id> --cmd <name> ...`, which binds the card to the current patch and pictures signature), then `node scripts/cards.mjs decision --cmd <name> --decision apply|skip|change --card <id>` (refuses unless the card's stored signature equals the current patch+pictures signature); for a proposal marked "no card needed" in `private/pass/<name>.json` (pictures, visible text, attributes and normalized CSS all identical) `node scripts/cards.mjs decision --cmd <name> --decision apply --auto` logs it in one line in `private/pass/auto-log.md`; then `node scripts/cards.mjs check-pass` (receipt `pass-decisions`, run with `--exec`) | Claude records Hadi's card answers |
| Apply | `node scripts/cards.mjs apply --cmd <name>` for applied ones only (it runs `git apply private/pass/<name>.patch` and records the file hashes as a recorded writer), then `npm run build` and `lint-tokens` | Claude |
Optional extras `bolder`, `quieter`, `overdrive` run only when a critique card named them and Hadi picked them (`private/cards/impeccable-<command>-pass-use.json`); without that card the receipt is refused.

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- One card per proposal, in the fixed order, each showing the before/after picture and recorded with `--cmd <name>` (`node scripts/cards.mjs record --id <id> --cmd <name> ...`): "<command>: <what it proposes in one line>. Apply it?" Options: Apply it (Recommended when it clearly helps) / Skip it / Change it (then say how, in your own words).
- Only when the before and after pictures (1440 and 390), visible text (`innerText` at both widths), attributes (`href`, `alt`, `aria-*`, `title`) and normalized CSS are all identical (`visible: false`) does a proposal need no card: it is applied and logged in one line (`--auto`). Anything else gets a card; `--auto` refuses it.
- A command held for a later pass (for example typeset and adapt for the phone pass) is written under `## Held` in `WORKFLOW.md`; `/smart-website:status` lists it until it is done or dropped.

## The nine steps (propose-only)
For each command, in this order, run `node scripts/run-impeccable.mjs --cmd <name> --stage pass`. It writes `private/pass/<name>.patch`, `<name>-before.png`, `<name>-after.png` (1440) and the same at 390 (`-before-390.png`, `-after-390.png`), and `private/pass/<name>.json` (`visible`, `samePictures`, `touchesContent`, `textChanged`, `attrsChanged`, `cssChanged`, `buildOk`, the files proposed), then makes the receipt. A patch that does not build is marked visible and gets a card showing the error. Because the work happens in a copy, a pass cannot change `src/`, `public/`, `content/`, config or dependencies of the project; `run-skill.mjs` still compares the digest as a second check.
1. typeset 2. layout 3. colorize 4. animate 5. delight 6. distill 7. adapt (phone) 8. optimize (speed) 9. polish.
Rules: Home only; inner pages never get their own redesign; copy commands (`delight`) may reword but may not add a claim, so run `check-brief.mjs` again after applying any copy change.
