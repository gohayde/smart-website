# smart-website
Hadi's one workflow for premium websites, build only (no contract, onboarding, upsell). Invoke as /smart-website.
| File | Purpose |
| --- | --- |
| skills/smart-website/SKILL.md | The index: ground rules, receipts, the command table and order |
| commands/*.md | One command per phase (`/smart-website:setup` ... `:handoff`, plus `:pass`, `:pages`, `:status`) with its gate, receipts, sub-skill commands and cards |
| skills/smart-website/references/impeccable-stages.md | Every Impeccable command, its one stage, who approves (enforced in `scripts/registry.mjs`) |
| skills/smart-website/references/content-checklist.md | What a local-business site must say |
| skills/smart-website/modules/ | Detailed sub-processes (MODULE.md each) moved from Hayde-Skills |
| skills/smart-website/references/course-design-rules.md | Design rules from the course |
| skills/smart-website/references/premium-standards.md, prompts.md | Standards and prompts |
| skills/smart-website/references/cohesion.md, reviews-pattern.md | Cohesion rules (rhythm, surfaces, one card, states, fluff) and the reviews pattern |
| skills/smart-website/references/content-json-prompt.md | The content JSON prompt (benefits first, slots, no styling) |
Business-side skills (contract, onboarding, offboarding, review rounds) stay in the Hayde-Skills repo.
Default stack: Astro static on Cloudflare (since 2026-12-21). Phase 0 checks the real repo stack against the Stack line in AGENTS.md.
**Rule: every change under `skills/` bumps the version in BOTH `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` (same number, in the same PR). Without a bump, Claude Code sees no update. CI (`version-check`) fails the PR otherwise.**
Doors: `scripts/install-hooks.mjs` wires gate checks into git push, `npm run build` and merge. `scripts/state.mjs` pins the skill version per project. Run `node skills/smart-website/scripts/selftest.mjs` after any change under `scripts/`.
Receipts: every sub-skill or script a phase relies on leaves a receipt (`scripts/run-skill.mjs`); `scripts/gate.mjs` verifies receipts and output hashes. Never hand-write outputs of an owner skill; see the owner table in SKILL.md.
Cards: every question to Hadi is ONE button card (`scripts/cards.mjs`, `scripts/check-reply.mjs`). The client's form is `docs/CLIENT-BRIEF.md` in each project; `scripts/check-brief.mjs` checks every claim against it. Gemini runs the Impeccable commands; the fallback decision is made in `:setup`.
