---
description: Phase 1. Choose the lane: base template, reference, or from scratch.
---

# /smart-website:lane (gate 1)

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

## What it does
1. Asks whether there is a template, then whether there is a reference.
2. Records the lane with a receipt. Home first is the default order in every lane.
3. Nothing is built here.

## The gate it opens
`node scripts/gate.mjs done 1 --lane base|reference|scratch`. Needs the `lane` receipt and `Lane:` in WORKFLOW.md.

## Receipts it needs (moved from the SKILL.md table; the gate line above lists the 0.6.0 ids)
`R` = `node scripts/run-skill.mjs`. Slash sub-skills use the three-step form (begin, run, finish with `--ran-by`). Scripts use `--exec`.

| Phase | Receipts (id: what makes it) |
| --- | --- |
| 1 | `lane`: `R smart-website lane --id lane --exec "node scripts/set-lane.mjs <lane>" --writes private/lane.txt`. "Home first" is a scope, not a lane: write `Scope: home-first` in `SCOPE.md`; gates then cover Home only (shape receipts, section map, content, mocks, build) and the other pages wait in `private/later.md`. |

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| Record lane | `node scripts/set-lane.mjs <lane>` through the receipt wrapper | Claude |

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- `do-you-have-a-template`: "Do you have a template?" Yes, use the base (Recommended when one is qualified) / No.
- `do-you-have-a-reference` (only if no template): "Do you have a reference?" Yes, image or link / No, create from scratch (Recommended when none) / Show me options from the best competitors.

## The phase text (moved from SKILL.md 0.5.1, ids updated; the 0.6.0 notes below win where they differ)
First popup: "Do you have a template?"
- **Yes (or a qualified base exists for this trade in `templates/index.json`):** base lane (a saved template of page and section layouts; quality first, no time target). Follow the base-lane phase table in `references/base-templates.md` (it replaces phases 3 to 6): research first, fill named slots, validate with `scripts/validate-slots.mjs`, pick a token preset, show the populated Home and service screenshots (Hadi approves), then build and finish. If nothing is qualified, use the standard lane.
- **No:** ask "Do you have a reference?" Yes, image or link / No, create from scratch (Recommended when none) / Show me options from the best competitors.
A finished site becomes a base only after the qualification checks in `references/base-templates.md` (phase 9).
