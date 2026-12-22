---
description: Show where the project stands: version, stack, lane, gates, receipts, held commands, and the next command.
---

# /smart-website:status

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

## What it does
1. Runs `state.mjs show` and `gate.mjs status` and says the result in one line.
2. Lists Held commands until they are done or dropped, and shows gates marked as already supported (older project) once, not in every reply.
3. When a pull request exists, adds one plain line: a pull request is a proposal to add our changes to the main version; merge accepts it.

## The gate it opens
None. Read only.

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| Show | `node scripts/state.mjs show`, `node scripts/gate.mjs status` | Claude |

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- None. `status` never asks anything; it tells Hadi in one line which command runs next.
