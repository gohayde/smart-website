# Changelog

## 0.6.0 council pass (Codex and Gemini reviewed, cross-examined, agreed)
- The main CTA label comes from the project (`Sticky CTA: <label>`), never "Book now" built in. It must float at the top, a quarter, the middle, three quarters and the bottom, on desktop and phone, pinned (fixed or sticky), tappable, not covered. No waiver and no off switch (`--no-sticky` and the WORKFLOW.md exception are gone). `check-content.mjs` reads the same label.
- Bug fixes both seats confirmed in the code: `home-first` default honoured by gate 4 and `state.mjs`; `brief-coverage` and `pass-decisions` registered with the right flags; the `:setup` fallback card now honours Hadi's own "Claude" pick; `pages-open` no longer reopens Hadi's Home mock approval (gate 5) and a full-scope project needs `impeccable-design-pages`; HANDOFF-MESSAGE.md judged by its own rule; link check allows Home only until pages are open; Gemini probe quotes the prompt for `.cmd` wrappers; `AGENTS.md` and mtime guards; `var(--button-radius)` allowed; `pathToFileURL` in `state.mjs`; check-buttons falls back to the PC's Chrome or Edge.
- Contradictions removed: batched popups in `style.md`, forced dark open and close in the scoring rubric, placeholder reviews, review consent schema (`yes | asked | no`); the handoff no longer carries one client's fixed questions.
- NOT done (agreed by both seats as next): tie the export, approval and release commit together; isolate `:pass` proposals in a throwaway checkout (propose-only currently compares src, public, content); check same-site absolute links; clinic and Dubai wording in `claims-vocab.json` and the clinic rows of `check-content.mjs`; merge the old "moved from 0.5.1" text in `commands/*.md` into one procedure each; one wrapper script that runs an Impeccable command through Gemini or Codex.


## 0.6.0 (2026-12-22) one command per phase, one card per question, a real client brief

Why: the Dr Ranen Rambrij build showed what 0.5.1 still missed: long phase text in one file, reports Hadi had to read, a brief pasted late and cut off (found wrong Saturday hours, a sport the doctor never named, made-up causes, missing career history only at the end), Gemini that could not run unattended (Codex ran all nine pass commands and nobody knew until the stage started), old pages still linked from the new Home, and no Book now on the phone. Improved, not rebuilt: every 0.5.1 rule is still there.

1. Each phase is its own command (`commands/*.md`): `/smart-website:setup`, `:lane`, `:research`, `:style`, `:plan`, `:mock`, `:home`, `:score`, `:pass`, `:finish`, `:handoff`, `:pages`, `:status`. Each file: what it does in 3 lines, the gate, the receipts, the exact sub-skill commands and who runs them, the cards it asks. SKILL.md is the index (rules, command table, order). `/smart-website` with no argument runs `state.mjs show` and starts the `Next command`.
2. Questions: always ONE button card, never a report. Rule in SKILL.md and in every command file; `cards.mjs` refuses a card with two questions, under 2 or over 4 options, no marked first pick or no consequence line; `check-reply.mjs` fails a reply with more than one question mark, a list of questions, a table of options or a long message before a card; it also lints the command files.
3. Impeccable stages (`references/impeccable-stages.md`, enforced in `registry.mjs`): receipt ids are `impeccable-<command>-<stage>`; delight in phase 3 and any pass command before Home exists are refused; bolder, quieter and overdrive need a card with Hadi's pick; onboard, live, ios, android, native, visualize are refused. `:pass` is propose-only (patch plus before/after pictures, source digest must not change), one card per proposal, `pass-decisions` receipt. Phase 0 tests Gemini for real (`probe-gemini.mjs`: throwaway worktree, non-interactive and auto-approve flags read from `--help`, a written patch required) and records `ok | blocked (reason) | missing`; one fallback card (Gemini, Codex, Claude) in `:setup`; receipts store `ran_by`; a receipt that does not match the recorded decision fails.
4. Client brief: `docs/CLIENT-BRIEF.md` verbatim, `brief.md` facts tagged `[src: L<n>]` or `[ASSUMED]`, the "Is this the end of the form?" card, form questions need an answer or "Not answered" (`check-brief.mjs --form`, receipt `brief-form`). AGENTS.md and CLAUDE.md rule written by `:setup` and checked by gate 0. `check-brief.mjs --src content|dist` matches hours, prices, durations, years, credentials, services, conditions, sports, phone, address, social links, payment methods, outcome promises and superlatives to the brief (receipts `brief-check-mock`, `-prepass`, `-clarify`, `-handoff`; the clarify check must come after clarify); `--coverage` checks the opposite (`brief-coverage`). `references/claims-vocab.json` is the word list; a project adds its own in `docs/claims-vocab.json`.
5. Content completeness: `references/content-checklist.md`, `check-content.mjs` (receipts `content-check` in phase 4 and `content-check-final` before handoff); missing row becomes one card; structure rule (`visitor_question`, no repeated section, order what, trust, cost, book).
6. Always on: the main CTA floats on desktop and phone, label read from the project (`Sticky CTA: <label>`), checked at the top, quarter, middle, three quarters and bottom (`check-buttons.mjs` at 1440 and 390; written exception only in WORKFLOW.md); Directions pin check (`--directions`); REQUIRED-SECTIONS.md must list both; `check-links.mjs` (no link or route outside SITEMAP.json, no link to a page not built yet); Home first is the default order (`gate.mjs pages-open` after Hadi approves Home with the client's feedback; the phase 5 approval now covers Home only).
7. Preview and handoff: readable `<name>.pages.dev` project name, noindex until go-live, `## Go-live flip` section (gate 0); `docs/HANDOFF-MESSAGE.md` (one short message, under 140 words, read aloud); each client item is its own card; `state.mjs show` explains "pull request" and "merge" once.
8. Smaller: real reviews from the client's public profile, word for word (reviews-pattern.md); `lint-tokens` fails a button that differs from the style sheet and text on a light accent without the dark ink token; phone review is the `adapt` step of `:pass` and part of gate 7; `## Held` list in WORKFLOW.md shown by status and checked at handoff; `gate.mjs done <n> --backfill "<reason>" --predates <rule version>` for a project that started on an older skill (shown once as `DONE*`, does not shut the doors; refused on a project pinned on a newer skill).

Receipt ids that changed (old to new): `impeccable-init` to `impeccable-init-style`, `impeccable-document` to `impeccable-document-style`, `impeccable-extract` to `impeccable-extract-home`, `impeccable-polish|harden|clarify` to `...-finish`. New required receipts: `brief-form`, `content-check`, `brief-check-mock`, `impeccable-design-home`, `check-links-N`, the three pre-pass reviews, `brief-check-prepass`, the nine `impeccable-<name>-pass`, `pass-decisions`, `brief-check-clarify`, `check-links-final`, `brief-check-handoff`, `brief-coverage`, `content-check-final`. An older project that has the old ids uses `--backfill ... --predates 0.6.0` instead of re-running old phases.

### Moved-rules checklist (nothing lost in the move)
Checked by comparing every line of the 0.5.1 phase text with the command files: all lines moved verbatim except the five listed as reworded. Receipt table rows moved with them (ids updated).

- [x] Phase 0 text (state init, hooks, selftest, Stack declaration, council fit check, tool table, "Always allow") -> `commands/setup.md`
- [x] Phase 1 text (template popup, reference popup, base-lane pointer) -> `commands/lane.md`
- [x] Phase 2 text (ask only name and reference, silent research, competitors file, main interview one question at a time, brief.md, reference breakdown, direction brief, goals) -> `commands/research.md`
- [x] Phase 3 text (init, shape, look and backend popups, style sheet, document) -> `commands/style.md` (reworded: step 1 now names the receipts)
- [x] Phase 4 text (reference measure, SCOPE.md, sitemap-builder, website-pass, mix, cohesion files, required sections, confirm) -> `commands/plan.md`
- [x] Phase 5 text (cut first, assets and Codex rule, mocks, show section by section) -> `commands/mock.md`
- [x] Phase 6 text (layers, tokens, preview-check, never loop) -> `commands/home.md` (reworded: Home only, design and extract receipts named)
- [x] Phase 7 text (audit, section compare, score, fix, rounds, show before and after) -> `commands/score.md` (reworded: first line and step 4; fixes are cards, layout/typeset/colorize moved to the pass)
- [x] Phase 8 text (a to c pipeline, checker, leftover sweep, local search, performance, contact route, preview link, EXPORT.json) -> `commands/finish.md`
- [x] Phase 9 text (final look, approval, under 250 words, needs you, template promotion, final popup) -> `commands/handoff.md` (reworded: first sentence points to HANDOFF-MESSAGE.md)
- [x] Receipts-per-phase table (rows 0 to 9) -> the "Receipts it needs" section of each command
- [x] Gate protocol, state paragraph, Change rules, Modules table, Files list, ground rules, receipts, doors, owner table, tone -> stay in SKILL.md (owner table and ground rules extended)

## 0.5.0 (2026-12-21) council upgrade: Codex, Gemini and Claude audited the skill against the real Rambrij build

Why: the build report showed gate 5 never logged, phases 6 to 9 never run, backfilled gates, two skill copies mixed (g2 text, g3 scripts), approvals lost when Hadi answered in words, and gate scripts that could be faked or that crashed into a pass.

Enforcement
- Gates now stand at the doors: `install-hooks.mjs` wires a pre-push hook, an npm `prebuild` script and `gate.mjs guard merge`.
- Receipts are checked against `registry.mjs`: right skill, right mode, and the real script (no `--exec "echo ok"`, no empty `--writes`).
- A backfilled gate 3, 4 or 5 keeps the build door shut. `done <n>` re-verifies every earlier phase. `done 99` is refused. A crashed cohesion check now fails instead of passing.
- Approvals in Hadi's own words are logged against screenshot hashes (`--approved-quote`); a hold such as "don't do anything" is refused. Phase 9 now hashes the export screenshots.
- `state.mjs` pins the skill version and path per project and stops the run if two copies mix; `state.mjs sync` writes the state block in WORKFLOW.md.

Speed and fit
- Shape once per layout, not per page. `Scope: home-first` now limits shape receipts, not just content checks.
- The base lane has its own gate path (phase 3 to 6) and `validate-slots.mjs` now checks nested lists (`services[].title`), phone and bool slots. `templates/index.json` exists (empty until a base qualifies).
- Stack-aware build output (`dist/`, `out/`, or plain html) instead of assuming one.

Bugs fixed
- Windows: `check-tools.mjs` finds `.cmd` tools and `agy.exe` off PATH, and splits skill dirs with the right delimiter. `lint-tokens.mjs` reads CRLF files and Tailwind v4 `@theme`, counts fonts defined in tokens, and no longer flags `clamp()` spacing. `sbs.mjs` names files with the width so the gate can match them.
- `audit-page.mjs`: breadcrumbs are not tap-target failures, the FAQ check no longer clicks the menu button, more call-to-action wording is recognised, more cliches caught. `preview-check.mjs` now runs 820 too and forwards `--allow`.
- `check-rhythm.mjs` no longer forces dark-open and dark-close on every site (`Rhythm edges:` in RHYTHM.md); `council-gate.mjs merge` now uses its `--branch` and the merge door.

Housekeeping
- Client taste (Rambrij font exception, footer, outlines) moved out of global rules into per-project files. Removed `LEGACY-FULL.md`. Fixed the "Book on WhatsApp" example, the sample-reviews flag name, the preview-server command for Windows, and the `done 6` / `check 7` order.
- New change rules in SKILL.md: late client brief, feedback pass, deferred mobile, resuming.
- `selftest.mjs` tries to cheat the gates and must pass.

Not done yet (honest list)
- No qualified Astro base template ships yet, so the one-hour lane cannot start. First base to be extracted from the first finished site.
- Receipts are stronger but still partly attested for slash skills (the agent runs them); CI re-verification is the next step.
- Module script fixes (bootstrap-github-repo, diff, measure, scan-media-inventory) and a seeded local-business quality gallery.
