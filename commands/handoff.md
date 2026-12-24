---
description: Phase 9. Hadi approves the final look; writes HANDOFF.md and ONE short message to read aloud to the client.
---

# /smart-website:handoff (gate 9)

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

## What it does
1. Shows Hadi the final look (screens of the exact export) and logs his yes against file hashes.
2. Runs the last brief check, the brief coverage check and the content check; writes HANDOFF.md for the agent.
3. Writes ONE short message for the person who presents the site: what is done and what we need from the client. No report.

## The gate it opens
`node scripts/gate.mjs done 9 --approved "<export id>" --approved-quote "<his words>"`. Needs `handoff`, `brief-check-handoff`, `brief-coverage`, `content-check-final`, `docs/HANDOFF-MESSAGE.md` (read-aloud message, under 140 words), every ASSUMED fact listed, the `## Held` list empty, no skipped or backfilled step.

## How the receipts are made
`R` = `node scripts/run-skill.mjs`. Slash sub-skills use the three-step form (begin, run, finish with `--ran-by`). Scripts use `--exec`.

| Phase | Receipts (id: what makes it) |
| --- | --- |
| 9 | `handoff` (`HANDOFF.md` lists accepted findings, assumptions, open client items, hand edits, and every skipped or backfilled step, which must be none). |

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| Checks | `check-brief.mjs --src private/export --stage handoff`, `check-brief.mjs --coverage --src private/export --stage coverage` (receipt `brief-coverage`), `check-content.mjs --src private/export --out private/content-check-final.json` (receipt `content-check-final`) | Claude |
| Handoff files | `HANDOFF.md` (agent), `docs/HANDOFF-MESSAGE.md` (read aloud) | Claude |
No Impeccable command runs in this phase.

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- `final-look`: the final screens of the exact export. Options: Approve this version (Recommended) / Change something.
- `client-look-ok`: "Does the client say the look and wording are OK?" Ask now (Recommended) / Leave it for later / Not needed.
- `client-review-consent`: "Do we have the client's consent to show the reviews?" Ask now (Recommended) / Leave it for later / Not needed.
- One card per REAL open item, read from `private/brief-form.json` (assumed facts), `private/content-check-final.json` (rows left open) and `content/reviews.json` (reviews without consent). Examples of the pattern, never a fixed list: review consent, the enquiry email, hours that differ between the form and Google. Each is its own card: Ask the client now (Recommended) / Leave it for later / Not needed. Use the business name or "the client", never a person's name or gender. An item that is not open for this client is not asked.
- `whats-next`: "What next?" Final pre-launch check (Recommended) / Design tweaks / Done.

## Procedure
Run `node scripts/gate.mjs check 9` first (phase 8 needs `private/EXPORT.json` cut by `export-site.mjs` from a clean checkout of HEAD into `private/export/`, with every check set to pass for that export digest; `done 9` stores that digest next to Hadi's yes, and `node scripts/gate.mjs export-check` or `export-site.mjs --verify` verifies `private/export/` and refuses a release of any other artifact or commit).
First write `docs/HANDOFF-MESSAGE.md` (see below) and `HANDOFF.md` (the gate needs both before it will log phase 9). They are the only files that may be committed after the export was cut; the release check allows a commit that touches only them, `docs/left-out.json` and `WORKFLOW.md`. Then show Hadi the final **look** (screens). GATE: his explicit yes for that version, logged with `node scripts/gate.mjs done 9 --approved "<export id>" --approved-quote "<his words>"` (the gate hashes `private/export-shots/` and stores the export digest next to his yes). `HANDOFF.md` is under 250 words: what was built, what was assumed, and "Needs you" (only what tools cannot do: notification email or WhatsApp number check, real photos, domain, publishing, professional review of regulated content). Add "What this industry needed that this skill did not cover." Promote it to a base only if it passes the qualification checks in `references/base-templates.md` and append recurring fixes to the run log (`modules/audit-run-logs`). Final popup: What's next? Final pre-launch check (Recommended) / Design tweaks / Done.


## The read-aloud message (docs/HANDOFF-MESSAGE.md)
ONE short message, under 140 words, plain words, no table, no list of questions. It says what is done and what we need from the client. The questions themselves reach Hadi as cards, never as a list. Example shape: "Your site's Home is ready to look at. Please tell us if the look and the wording are right. We also need: your OK to show your reviews, how quickly you reply to a booking, which email should get enquiries, when your stories and videos will arrive, and which opening hours are right, because your form and Google differ."
