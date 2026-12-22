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
| 8 | In this order: `impeccable-polish-finish`, `impeccable-harden-finish`, `impeccable-clarify-finish` (all code changes), `lint-tokens-final`, `checker` (ONE: Hallmark or Taste), `lighthouse`, `contact-test`, `export` (made once, as above; the record holds the build digest and commit, and `private/export-shots/` are screenshots of that exact export). `modules/site-qa` and `modules/hunt-hidden-errors` are checklists read during these steps; they call nothing. |

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| Polish, harden | `/impeccable polish`, `harden` (receipts `impeccable-polish-finish`, `impeccable-harden-finish`) | Gemini |
| Clarify | `/impeccable clarify` (receipt `impeccable-clarify-finish`), words only | Gemini |
| Brief check | `node scripts/check-brief.mjs --src dist --stage clarify` (receipt `brief-check-clarify`) | Claude |
| Tokens changed | `/impeccable document`, `extract` (receipts `impeccable-document-finish`, `impeccable-extract-finish`, with `--reason`) | Gemini |
| Checks | `lint-tokens.mjs`, `check-links.mjs`, checker, `lighthouse`, contact test, export | Claude |
Hardening checklists: `modules/site-qa`, `modules/hunt-hidden-errors` (one council pass through `scripts/council-gate.mjs`).

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- One card per claim `clarify` changed: "Clarify changed this line to X. Keep it?" Options: Keep (Recommended) / Put the old line back.
- One card for an unmatched brief claim you cannot fix by editing the copy: "The client never said X. Leave it out or approve it as an assumption?" Options: Leave it out (Recommended) / Approve as an assumption.
- `final-look` is asked in `/smart-website:handoff`.

## Procedure
Order: (a) all code-changing work first, in the order of the phase 8 receipts: `/impeccable polish`, `harden`, `clarify`, each with its receipt, using `modules/site-qa` and `modules/hunt-hidden-errors` as checklists (one council pass for the hidden-error hunt, through `scripts/council-gate.mjs`), then `/impeccable extract` and a final `/impeccable document` receipt with `--reason` if `DESIGN.md` must change. (b) Cut the final export and record its id (commit or build hash). (c) Verify that export, once each:
1. The one checker (Hallmark linter or Taste gate, not both). Fix every Floor failure; any fix makes a new export, so rerun only the affected checks.
2. **Leftover sweep:** every page and component for `[` placeholders, "Lorem ipsum", `$[PRICE]`, any previous client's name, city, phone or tracking ID.
3. **Local-search readiness** on the static export, as defined in `references/stack-and-state.md` (route inventory, links, unique titles and descriptions, fact-backed schema, canonicals, preview is `noindex`). Details in `modules/launch-site` (website parts only).
4. **Performance:** Lighthouse mobile once on Home (and one service page once the other pages exist) (reused from `site-qa`; rerun only for a new export): Performance 90+, report LCP, CLS, hero and font transfer bytes, say they are lab results.
5. **Contact route end to end** with the real adapter, including the WhatsApp conversion rules in `references/stack-and-state.md`; test lead arrives or the encoded draft is correct (Arabic and emoji); each event fires once and not on invalid or duplicate attempts.
6. Preview link: `modules/locallink`.
Run the five checks on the real build first. Then cut the export ONCE, with every result, as the `export` receipt: `node scripts/run-skill.mjs smart-website export --id export --exec "node scripts/export-site.mjs --check checker=pass --check leftoverSweep=pass --check localSearch=pass --check lighthouse=pass --check contactRoute=pass" --writes private/EXPORT.json`. The script hashes the real build output, names the commit and refuses while the source is uncommitted. A new build or commit changes the digest and clears the checks, so a fix means a new export and a re-run of the affected checks. Do not run `export-site.mjs` again after the receipt (that edits the receipted file). Then `node scripts/gate.mjs done 8`. Show Hadi screenshots of that same export and record his approval against its id.
