---
description: Phase 6. Build Home only, in layers, from the approved mock. Other pages wait for :pages.
---

# /smart-website:home (gate 6)

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

## What it does
1. Runs `/impeccable shape` once per layout, builds Home from the approved mock, then `/impeccable extract` to write the tokens.
2. Home first is the default order: no other page is built until Hadi approves Home with the client's feedback in hand.
3. Passes the layer exit checks before the next layer starts.

## The gate it opens
After the project is scaffolded (and again whenever `package.json` is created), run `node scripts/install-hooks.mjs` so `npm run build` and `git push` stop at the gates; the first run, in `:setup`, had no `package.json` yet. `node scripts/gate.mjs done 6` (run `check 6` first). Needs `impeccable-shape-<layout>`, `impeccable-design-home`, `impeccable-extract-home`, `build`, `lint-tokens` (base lane: `build`, `lint-tokens`).

## Receipts it needs (moved from the SKILL.md table; the gate line above lists the 0.6.0 ids)
`R` = `node scripts/run-skill.mjs`. Slash sub-skills use the three-step form (begin, run, finish with `--ran-by`). Scripts use `--exec`.

| Phase | Receipts (id: what makes it) |
| --- | --- |
| 6 | `impeccable-shape-<layout>` **once per distinct layout** (pages that share a layout name it in `SITEMAP.json` as `"layout"`; no `layout` means one per page; `home-first` means Home only), `impeccable-extract-home`, `build`, `lint-tokens`. Also no console errors and no overflow at 1440 and 390. **Base lane** (`--lane base`): phase 3 needs `impeccable-init-style` and `private/BASE.json` (`{"base","preset"}`); phase 4 needs `website-pass` and `slots-validated` (`R smart-website slots-validated --id slots-validated --exec "node scripts/validate-slots.mjs --schema templates/<base>/slots.schema.json"`); phase 5 needs `approval` of `private/populated/` screenshots; phase 6 needs `build` and `lint-tokens`. No style sheet, mocks or per-page shape. |

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| Layout brief | `/impeccable shape` once per layout (receipt `impeccable-shape-<layout>`) | Gemini |
| Build Home | `/impeccable craft` or `design` with the right mode (receipt `impeccable-design-home`) | Gemini builds through council on Hadi's PC; Claude verifies |
| Tokens | `/impeccable extract` after Home is built (receipt `impeccable-extract-home`) | Gemini |
| Build, lint | `npm run build` (receipt `build`), `node scripts/lint-tokens.mjs` (receipt `lint-tokens`) | Claude |
Pass commands (`typeset`, `delight` and the rest) are refused until this gate is done; they belong to `/smart-website:pass`.

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- `layer-blocker` (only when a layer fails its exit checks twice): "The <layer> check still fails: <one line>. What now?" Options: Try the other fix (Recommended) / Cut that element / Stop here.

## The phase text (moved from SKILL.md 0.5.1, ids updated; the 0.6.0 notes below win where they differ)
Run `node scripts/gate.mjs check 6` first.
Use `/impeccable design` with the right mode, `SECTION-MAP.json`, the approved mock, `BREAKDOWN.md` or `DIRECTION-BRIEF.md`, the course rules, and the content files. Project setup, tokens, chrome and Cloudflare config come from `modules/setup-website-project` under the contract at its top. Run `/impeccable shape` once per distinct layout first (receipt `impeccable-shape-<layout>`; a page without a `layout` in `SITEMAP.json` is its own layout), then `/impeccable craft` or `design` as receipt `impeccable-design-home`, then `/impeccable extract` as receipt `impeccable-extract-home` once Home is built. Build **Home** (Home first is the default; the other pages wait for `/smart-website:pages`), in layers, never mixed in one prompt: structure, motion, interaction, polish, performance. Build independent sections in parallel once tokens and chrome are locked. Write copy in ordinary words (taste-copywriting style). Wire the `lib/contact` adapter and its events. Pass the layer exit checks in `references/stack-and-state.md` before the next layer starts. Use only surface and palette tokens (`node scripts/check-cohesion.mjs tokens` must pass), the one grid and the one card component, and run `node scripts/preview-check.mjs --urls <every route> [--allow "<client font exception>"]` before every push. Use the locked section map; content that has no fitting section is resolved with Hadi's mock, not improvised. Never loop: if a layer fails its exit checks twice in a row, stop and show Hadi the one blocker.
