# Changelog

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
