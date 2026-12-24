---
description: Phase 7. The score and fix loop on Home: measure, critique, fix the three biggest gaps, repeat. Runs before :pass.
---

# /smart-website:score (gate 7)

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

## What it does
1. Measures Home with the audit script, runs detect and critique, scores the rubric with evidence, and fixes the three biggest gaps per round.
2. Never prints findings as a report: each finding that needs a taste decision becomes its own card, in order of impact; bugs and failed checks are just fixed and logged in one line.
3. Gate 7 closes only after `/smart-website:pass` has also run (its receipts and decisions are part of gate 7). After `/smart-website:pages` opens the site, the nine `:pass` receipts of Home are not asked for again; only the recorded `private/pass/decisions-check.json` (ok) is kept.

## The gate it opens
`node scripts/gate.mjs done 7` after `/smart-website:pass`. Needs per round: `detect-N`, `audit-page-N`, `critique-N`, `score-N`, `check-rhythm-N`, `check-buttons-N`, `lint-tokens-N`, `check-links-N`; before the pass: `impeccable-critique-prepass`, `impeccable-detect-prepass`, `impeccable-audit-prepass`, `brief-check-prepass`.

## How the receipts are made
`R` = `node scripts/run-skill.mjs`. Slash sub-skills use the three-step form (begin, run, finish with `--ran-by`). Scripts use `--exec`.

| Phase | Receipts (id: what makes it) |
| --- | --- |
| 7 (each round N) | `detect-N` (output `private/detect-N.json`, each finding fixed or accepted with a reason), `audit-page-N`, `critique-N`, `score-N` (`private/score-N.md`, cohesion lines), `check-rhythm-N`, `check-buttons-N`, `lint-tokens-N`. |

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| Measure | `node scripts/audit-page.mjs` (receipt `audit-page-N`) | Claude |
| Detect, critique, audit | `/impeccable detect`, `critique`, `audit` (receipts `detect-N`, `critique-N`; once before the pass `impeccable-detect-prepass`, `-critique-prepass`, `-audit-prepass`) | Gemini; the agent reads the output, Hadi does not |
| Checks | `check-rhythm.mjs`, `check-buttons.mjs` (the CTA on screen at 1440 and 390 at every scroll stop), `lint-tokens.mjs`, `check-links.mjs`, `check-brief.mjs --src dist --stage prepass` | Claude |
`layout`, `typeset` and `colorize` do NOT run here any more; they run once, in `/smart-website:pass`.

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- One card per critique, audit or detect finding that needs a taste decision, in order of impact, each with the before/after picture where there is one: "<finding in plain words>. Fix it?" Options: Fix it my way (Recommended) / Leave it / Try another way. Wait for the answer, apply it, then ask the next.
- Findings that need no taste decision (a bug, a failed check, a contrast number) are fixed without a card and logged in one line of `WORKFLOW.md`.
- `stop-or-go-on` (after round 3): "A named gap is still improving. Run one more round?" Yes (Recommended) / No, move to the pass.

## Procedure
Run `node scripts/gate.mjs done 6` right after the build passes (that is `/smart-website:home`), then `node scripts/gate.mjs check 7`; finish with `done 7` after the exit rules pass AND `/smart-website:pass` has run.
Read `references/scoring-rubric.md` and `private/LOOK.json` (`tone`: `calm` or `loud`) so every dimension is judged against the matching tone bar (never penalise `electric-loud`, `industrial-bold` or `bright-playful` sites for saturated full-colour sections, heavy condensed caps, or illustrated icons). Each round:
1. Run `node scripts/audit-page.mjs --urls <every route> --shots --states --sections --out private/audit-N` (screenshots for the first url, Floor checks for all). It captures 1440, 820 and 390 (first screen, scroll checkpoints, full page, flash-at-load) and measures banned or default fonts, contrast, overflow, tap targets, hidden content, reduced motion, console errors, keyboard focus, a real call to action above the fold and anti-slop signals. Score the rubric on Home (once `/smart-website:pages` has run, also one service page and Contact); any Floor failure on any route in scope blocks exit. Distinction on Home must be 8 or more (see rubric).
2. Compare with the target **section by section** (`sbs.mjs`, build crops from `private/audit-N/sections/`, at 1440 and 390): alignment, gap between heading and content, card size, image crop. Add the five Cohesion scores (`references/scoring-rubric.md`), threshold 8 each. Pixel diff only for regions that must match and for regressions.
3. Score every dimension with evidence, and run the Floor checks. Write `private/score-N.md`.
4. Fix the three biggest gaps only. Each finding that needs a taste decision becomes its own card, in order of impact (never a printed report); bugs and failed checks are just fixed and logged in one line. `layout`, `typeset` and `colorize` do NOT run in this loop; they run once, in `/smart-website:pass`. Re-measure only affected sections and widths.
5. Rounds: 3 by default, up to 2 more only while a named gap is measurably improving. Last round: one blind fresh-eyes review. Exit rules and the failure exit are in the rubric.
Show Hadi the **visual** before and after crops with three plain lines (what was off, what changed, why it looks better). This is how his eye improves.
