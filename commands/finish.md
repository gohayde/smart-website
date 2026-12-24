---
description: Phase 8. Finish on one export: polish, harden, clarify, the brief check, then each check once.
---

# /smart-website:finish (gate 8)

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

## What it does
1. Runs the code-changing commands in order (polish, harden, clarify), then the brief check AFTER clarify, because clarify may reword but may not add a claim.
2. Cuts one export and checks it once: the one slop checker, leftover sweep, local-search readiness, Lighthouse, contact route, links.
3. Runs `document` and `extract` again only if tokens changed.

## The gate it opens
`node scripts/gate.mjs done 8`. Needs `impeccable-polish-finish`, `impeccable-harden-finish`, `impeccable-clarify-finish`, `brief-check-clarify`, `lint-tokens-final`, `check-links-final`, `checker`, `lighthouse`, `contact-test`, `export`.

## How the receipts are made
`R` = `node scripts/run-skill.mjs`. Slash sub-skills use the three-step form (begin, run, finish with `--ran-by`). Scripts use `--exec`.

| Phase | Receipts (id: what makes it) |
| --- | --- |
| 8 | In this order: `impeccable-polish-finish`, `impeccable-harden-finish`, `impeccable-clarify-finish` (all code changes), `lint-tokens-final`, `checker` (ONE: Hallmark or Taste), `lighthouse`, `contact-test`, `export` (cut into `private/export/` from a clean checkout of HEAD; checks run against `private/export/` and record the export digest; `private/export-shots/` are screenshots of that exact export). `modules/site-qa` and `modules/hunt-hidden-errors` are checklists read during these steps; they call nothing. |

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| Polish, harden | `/impeccable polish`, `harden` (receipts `impeccable-polish-finish`, `impeccable-harden-finish`) | Gemini |
| Clarify | `/impeccable clarify` (receipt `impeccable-clarify-finish`), words only | Gemini |
| Brief check | `node scripts/check-brief.mjs --src dist --stage clarify` (receipt `brief-check-clarify`) | Claude |
| Tokens changed | `/impeccable document`, `extract` (receipts `impeccable-document-finish`, `impeccable-extract-finish`, with `--reason`) | Gemini |
| Checks | `lint-tokens.mjs`, `check-links.mjs`, cut export (`export-site.mjs` into `private/export/`), serve `private/export/` (`export-site.mjs --serve`), run checker, `lighthouse`, contact test on `private/export/`, then record checks (`export` receipt) | Claude |
Hardening checklists: `modules/site-qa`, `modules/hunt-hidden-errors` (one council pass through `scripts/council-gate.mjs`).

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- One card per claim `clarify` changed: "Clarify changed this line to X. Keep it?" Options: Keep (Recommended) / Put the old line back.
- One card for an unmatched brief claim you cannot fix by editing the copy: "The client never said X. Leave it out or approve it as an assumption?" Options: Leave it out (Recommended) / Approve as an assumption.
- `final-look` is asked in `/smart-website:handoff`.

## Procedure
Order: (a) all code-changing work first, in the order of the phase 8 receipts: `/impeccable polish`, `harden`, `clarify`, each with its receipt, using `modules/site-qa` and `modules/hunt-hidden-errors` as checklists (one council pass for the hidden-error hunt, through `scripts/council-gate.mjs`), then `/impeccable extract` and a final `/impeccable document` receipt with `--reason` if `DESIGN.md` must change. Commit the code changes. (b) Cut the final export from a clean checkout of `HEAD`: run `node scripts/export-site.mjs`. It refuses uncommitted source, checks out `HEAD` in a clean temp worktree (with `node_modules` linked from the project and `.smart-website` from the checkout), builds there with `CI=1`, copies the build output into `private/export/`, and writes the digest of `private/export/`, commit, routes and `builtAt` to `private/EXPORT.json`. (c) Serve `private/export/` (`node scripts/export-site.mjs --serve`, or any static server pointed at `private/export/` — NEVER `dist/`) and verify that exact artifact, once each:
1. The one checker (Hallmark linter or Taste gate, not both) against `private/export/`. Fix every Floor failure; any fix must be committed and cut into a new export. A new export has a new digest, so every check result from the old digest is dropped: rerun all five checks against the new export (a changed `DESIGN.md` also reopens its phase 3 receipt: record it with `--reason`).
2. **Leftover sweep:** every page and component in `private/export/` for `[` placeholders, "Lorem ipsum", `$[PRICE]`, any previous client's name, city, phone or tracking ID.
3. **Local-search readiness** on `private/export/`, as defined in `references/stack-and-state.md` (route inventory, links, unique titles and descriptions, fact-backed schema, canonicals, preview is `noindex`). Details in `modules/launch-site` (website parts only).
4. **Performance:** Lighthouse mobile once on Home (and one service page once the other pages exist) against the served `private/export/` URL (never `dist/`; rerun only for a new export): Performance 90+, report LCP, CLS, hero and font transfer bytes, say they are lab results.
5. **Contact route end to end** against the served `private/export/` URL with the real adapter, including the WhatsApp conversion rules in `references/stack-and-state.md`; test lead arrives or the encoded draft is correct (Arabic and emoji); each event fires once and not on invalid or duplicate attempts.
6. Preview link: `modules/locallink`.
Once the five checks pass against `private/export/`, record every result tied to that export digest as the single `export` receipt: `node scripts/run-skill.mjs smart-website export --id export --exec "node scripts/export-site.mjs --record-checks --check checker=pass --check leftoverSweep=pass --check localSearch=pass --check lighthouse=pass --check contactRoute=pass" --writes private/EXPORT.json`. Each check stores the digest of `private/export/` it was run against; a check recorded for another digest is ignored. Every gate and release check (`gate.mjs export-check`, `export-site.mjs --verify`, `council-gate.mjs merge --release`) compares against `private/export/` (not `dist/`). Any code fix requires a new commit, a new `node scripts/export-site.mjs` build into `private/export/`, and re-running the affected checks. Do not edit `private/EXPORT.json` or `private/export/` after the receipt. Then `node scripts/gate.mjs done 8`. Show Hadi screenshots of that same `private/export/` artifact and record his approval against its id.
