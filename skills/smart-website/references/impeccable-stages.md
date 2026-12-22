# Impeccable stages: one stage per command, run by Gemini, approved by card

Every Impeccable command is assigned to ONE stage or marked NOT USED. `scripts/registry.mjs` enforces this table: a receipt id must be `impeccable-<command>-<stage>` (for example `impeccable-typeset-pass`), the stage must be one the command is allowed at, and the command must be allowed to run yet (the pass needs Home built, gate 6 done). Change the table only with a written reason in `CHANGELOG.md`; edit `IMPECCABLE` in `registry.mjs` in the same change.

| Command | Stage (command) | Changes the look? | Hadi approval |
| --- | --- | --- | --- |
| init | Phase 3 (`:style`), id `impeccable-init-style` | no | none |
| shape | Phase 3 site level (`impeccable-shape-site`); Phase 6 once per layout (`impeccable-shape-<layout>`) | no | none |
| document | Phase 3 (`impeccable-document-style`); again at the end of Phase 8 if tokens changed (`impeccable-document-finish`) | no | none |
| craft / design (build) | Phase 6 `:home` (`impeccable-design-home`) and `:pages` (`impeccable-design-pages`) | yes | the approved mock covers it |
| extract | Phase 6 after Home is built (`impeccable-extract-home`), and Phase 8 (`impeccable-extract-finish`) | no | none (feeds `:pages`) |
| critique, detect, audit | Phase 7 score rounds (`critique-N`, `detect-N`), and once before the pass (`impeccable-critique-prepass`, `-detect-prepass`, `-audit-prepass`) | no | none (the agent reads; findings become cards) |
| typeset | `:pass` step 1 (`impeccable-typeset-pass`) | yes | card per proposal |
| layout | `:pass` step 2 | yes | card per proposal |
| colorize | `:pass` step 3 | yes | card per proposal |
| animate | `:pass` step 4 | yes | card per proposal |
| delight | `:pass` step 5 | yes | card per proposal |
| distill | `:pass` step 6 | yes | card per proposal |
| adapt | `:pass` step 7 (phone) | yes | card per proposal |
| optimize | `:pass` step 8 | no (speed) | none unless it changes a picture |
| polish | `:pass` step 9 (`impeccable-polish-pass`) and Phase 8 (`impeccable-polish-finish`) | small | none unless the diff shows a visible change |
| harden | Phase 8 (`impeccable-harden-finish`) | no | none |
| clarify | Phase 8, AFTER the brief check of the built copy and before the final one (`impeccable-clarify-finish`, then `brief-check-clarify`) | yes (words) | card per changed claim |
| bolder, quieter, overdrive | NOT USED by default; only if a critique card says so and Hadi picks it (`private/cards/impeccable-<command>-pass-use.json`) | yes | card |
| onboard, live, ios, android, native, visualize | NOT USED for local-business sites | none | none |

## Rules
- **Home first, then everything else.** `:pass` runs on Home only. Order: build Home, score loop, `:pass` (nine commands), document, extract, client approval of Home. Only then `:pages` builds every other page from the same design, structure, tokens and components (the extract output). Inner pages never get their own redesign.
- **Propose-only.** Each `:pass` command writes `private/pass/<name>.patch` and `<name>-before.png`, `<name>-after.png`; it applies nothing (`run-skill.mjs` compares a digest of `src/`, `public/`, `content/` at begin and finish and refuses the receipt if it changed). Then one card per proposal (apply, skip, change). Only applied patches are committed. Receipts record applied and skipped (`private/pass/decisions.json`).
- **Gemini runs the Impeccable commands, always.** Phase 0 (`check-tools.mjs`, `probe-gemini.mjs`) runs a real test: Gemini in a throwaway worktree with its non-interactive and auto-approve flags (read from `--help`), asked for one cheap job, and it must write a patch. The result is `gemini: ok | blocked (reason) | missing`. Receipts store `ran_by`.
- **Fallback chain, decided in phase 0, not mid-build:** Gemini, then Codex, then Claude itself. If Gemini is not ok, the `:setup` card tells Hadi once ("Gemini cannot run unattended here, Codex will run the Impeccable pass, OK?") and records the answer in `private/fallback.json`. The gate fails if a receipt says Claude (or Codex) ran a command the table assigns to Gemini without that recorded decision. In the Rambrij build Gemini could not get file permissions, Codex ran all nine commands, and nobody knew until the stage started.
- Every command runs through the three-step receipt wrapper (begin, run, finish with `--ran-by`) with its stage in the receipt id.
- Copy commands (`clarify`, `delight`) may reword but may not add a claim; `check-brief.mjs` runs after them.
