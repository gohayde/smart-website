---
description: Phase 0. Pin the skill version, wire the doors, test every tool (including a real unattended Gemini run), decide the fallback chain, write the project rules.
---

# /smart-website:setup (gate 0)

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

## What it does
1. Pins the skill version, installs the gate doors, runs the selftest, and tests every tool. Gemini gets a REAL unattended test in a throwaway worktree, not only `--version`.
2. (Plain truth, say it on the card: if the fallback is **Claude**, `run-impeccable.mjs` cannot drive Claude itself. It prints the exact manual steps and stops with exit 3, and Claude then does the throwaway-copy work by hand and makes the receipt with `--ran-by claude`. Gemini and Codex run unattended. This is slower and has less proof, so prefer Codex.) If Gemini is not ok, asks ONE fallback card now (Gemini, then Codex, then Claude) and records the answer, so nobody finds out mid-build who runs the Impeccable pass.
3. Writes the project rules: Stack line, the brief rule in AGENTS.md and CLAUDE.md, the readable preview name, the go-live flip steps.

## The gate it opens
`node scripts/gate.mjs done 0`. Needs: `tool-check` receipt, `private/fallback.json` when Gemini is not ok, the Stack and Council seats lines, `Preview project:` line, a `## Go-live flip` section, and the brief rule in AGENTS.md and CLAUDE.md.

## How the receipts are made
`R` = `node scripts/run-skill.mjs`. Slash sub-skills use the three-step form (begin, run, finish with `--ran-by`). Scripts use `--exec`.

| Phase | Receipts (id: what makes it) |
| --- | --- |
| 0 | `tool-check`: `R smart-website tool-check --id tool-check --exec "node scripts/check-tools.mjs" --writes private/tools.json`. Stop if a required sub-skill or command is missing. Write the `Council seats:` line and every optional fallback in `WORKFLOW.md`. |

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| Pin, doors, selftest | `node scripts/state.mjs init`, `node scripts/install-hooks.mjs`, `node scripts/selftest.mjs` | Claude |
| Tool check | `node scripts/check-tools.mjs` (calls `scripts/probe-gemini.mjs`) | Claude runs the script; the probe starts Gemini itself with its non-interactive and auto-approve flags (read from `--help`) in a throwaway worktree and requires a written `probe.patch` |
| Fallback decision | `node scripts/cards.mjs record --id gemini-fallback ...` then `node scripts/cards.mjs fallback --runner codex|claude` | Claude, after Hadi answers the card |
Result is stored as `gemini: ok | blocked (reason) | missing` in `private/tools.json`. Every later Impeccable receipt records `--ran-by`.

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- `gemini-fallback` (only when Gemini is blocked or missing): "Gemini cannot run unattended here, so Codex will run the Impeccable pass. OK?" Options: Yes, Codex runs it (Recommended) / No, Claude runs it / Wait, I will fix Gemini first. If Codex is also down the first option is Claude. Asked once; the answer is recorded and never asked again.
- Nothing else is asked in this command. Tool and stack facts are found, not asked.

## Procedure
First: `node scripts/state.mjs init` (pins the skill version and path), `node scripts/install-hooks.mjs` (the doors), and `node scripts/selftest.mjs` once after installing or updating the skill (it tries to cheat every gate and must pass). On Windows the tool check also finds `agy.exe` off PATH and `.cmd` tools such as `codex`.
**Declare the stack once:** `AGENTS.md` gets a `Stack:` line (`astro-static` is the default for new sites; an existing repo keeps the stack it really has, and the line must match `package.json`, which the gate checks). Name the build output folder too (`dist/` for Astro). **Council fit check:** test each seat (Codex, Gemini) on this PC and write `Council seats: codex ok, gemini missing` (the truth) in `WORKFLOW.md`; never promise a hand-off to a missing seat. Both lines are checked by `gate.mjs`.
Run the tool table in `references/stack-and-state.md`: Node, Chrome, Playwright, Impeccable, Taste, Hallmark linter, Lighthouse, ffmpeg, council seat, `gh`. Smoke-test each, record the working command, install what is safe (`npx skills add nutlope/hallmark -g`, `npm i -D playwright`). A missing required tool (Node, Chrome, Impeccable) stops the run with one clear message. A missing optional tool selects its fallback and is written in `WORKFLOW.md`. Ask Hadi to choose "Always allow" on permission prompts so the build runs without interruptions.


## Project rules this command writes (exact wording)
`AGENTS.md` gets (under the file map):
> Before writing or changing any content (copy, FAQ, condition cards, hours, fees, credentials, services), read `docs/CLIENT-BRIEF.md`. Use the client's own wording where it exists. Never invent facts, numbers, reviews, credentials, causes or sports. Where sources disagree, the client's form wins.

`CLAUDE.md` stays a pointer: `@AGENTS.md` plus the line `Client brief: docs/CLIENT-BRIEF.md`. Nothing else.

`WORKFLOW.md` gets `Preview project: <readable-client-name>.pages.dev` (for example `dr-ranen-rambrij.pages.dev`; a subdomain in front of the shared domain is normal and fine; never a random or generic name), `Council seats:`, `Gemini:` (ok, blocked with reason, or missing), `Fallback runner:` and:
```
## Go-live flip
Previews are noindex. When Hadi says go for an exact version: (1) remove the noindex meta and the X-Robots-Tag header, (2) set the canonical and sitemap host to the production domain, (3) point DNS, (4) run local-search readiness once on the live URL. Nothing here runs before his yes.
## Held
(commands held for a later pass, for example typeset and adapt held for the phone pass; each line ends [done] or [dropped] when finished)
```
