---
name: smart-website
description: One workflow that builds a premium, award-level local-business website in code, from a reference (image or link), from scratch with no reference, or from a saved template. Researches the business and competitors first, asks short button questions one at a time, builds with Impeccable as the design boss, then runs a scored fix loop with real measurements until the site is genuinely good, fast, ranks locally and converts. Website creation only: no contract, onboarding or upsell. Use this whenever the user says smart-website, build a website, build a site for a client, recreate this inspiration or reference, make a site from scratch, start from a template, or redo a site, even if they do not name the skill.
---

# /smart-website

Goal: a site that looks awards-level, loads fast, ranks in local search, says what the business does on the first screen, has a real call to action on every screen, and grows the client's revenue. Quality comes first; speed comes from AI doing the work, never from skipping a check.

Taste is the product. The loop trains it: **research, break down, build, score with evidence, fix, repeat.** Hadi judges looks only; the numbers and files are the agent's job.

Read `references/stack-and-state.md` before `/smart-website:setup`. It holds the stack, file chain, precedence, contact adapters and tool checks that every phase relies on.

## Ground rules (and why)

- **Plain, short English.** Hadi may write in Malayalam and English. Always answer in simple English.
- **Hadi approves pictures only:** the hero options, the mock and the final look. Never ask him to approve files, JSON or code. Every gate is a hard stop: write `GATE: waiting for Hadi's yes`, wait, and record the exact version he approved. A yes for one version does not cover the next. **A yes in his own words counts** (he often answers in chat, not on the card): log it with `gate.mjs done <n> --approved "<version>" --approved-quote "<his words>" [--approved-ref "<date or message id>"]`; the gate stores the hashes of the pictures he saw. "I think I approved it, don't do anything" is a HOLD: do not advance, do not log. Ask once for a clean yes. Why: he cannot judge taste from files, approvals tied to a version stop drift, and a withdrawn card once left gate 5 unlogged.
- **Every question is ONE button card.** 2 to 4 options, my pick first and marked (Recommended), one line of consequence each. Never a list of questions, a numbered list, a table of options or a long message before the card. After a critique, audit, detect or any review, do not print the findings: turn each finding into its own card, in order of impact, wait for the answer, apply it, then ask the next. Findings that need no taste decision (a bug, a failed check) are just fixed and logged in one line. No report files for Hadi: reports are for the agent; if Hadi must see something, it is a picture plus a card. Where no card tool exists, ask one short question and stop. A reply with more than one question mark, or a list of questions, fails (`scripts/check-reply.mjs`). A question a file already answers is never asked. Why: Hadi hates reading reports.
- **The client's form is the source of truth.** `docs/CLIENT-BRIEF.md` holds the client's words verbatim. Before writing or changing any content, read it; use the client's wording; never invent facts, numbers, reviews, credentials, causes or sports; where sources disagree, the client's form wins. `check-brief.mjs` runs before the Home mock is shown, before the pass, after clarify and before handoff; Hadi never sees a page that failed it. Clarify and delight may reword but may not add a claim.
- **Home first is the default order** for every project (not an option). Gates apply to Home until Hadi approves it with the client's feedback in hand; then `/smart-website:pages`. Pages not built yet stay in `private/later.md` and are not linked. No internal link and no route may point to a page that is not in `SITEMAP.json` (`check-links.mjs`); old pages of a replaced site are removed from the build, with no redirects unless Hadi asks.
- **The main CTA floats on screen at all times.** One call to action per site, chosen with the client as a marketing action ("Book now" for one client, "Get a quote" for another); the label is written once as `Sticky CTA: <label>` in `private/REQUIRED-SECTIONS.md` and every check reads it from there. It is visible and clickable at the top of the page, a quarter down, the middle, three quarters and the bottom, on desktop (sticky header) and on the phone (floating button or bar), with nothing covering it. `check-buttons.mjs` renders 1440 and 390 and scrolls to those five stops. The only exception is a written line `Exception: sticky-cta <width> - <reason>` in WORKFLOW.md. A business with a physical address also has the circular map-pin Directions button (footer, contact block, phone bar menu).
- **Gemini runs the Impeccable commands, always.** Phase 0 tests it for real; the fallback chain is Gemini, Codex, Claude, decided once in `:setup`. Receipts store `ran_by`; the gate fails if a command the table assigns to Gemini was run by anyone else without the recorded fallback decision. The nine pass commands only PROPOSE (patch plus before/after picture); one card per proposal; only applied patches are committed.
- **Impeccable is the design boss.** Never run two builder skills on the same page; they pull in different directions. Taste skill gives the fact-based brief and, if needed, its finish gate. Hallmark's theme library is not used.
- **One checker, once** (phase 8): Hallmark's `sloplint.mjs` if it runs on its own, else Taste's gate. Record the choice in `WORKFLOW.md`. Why: two checkers waste time and disagree.
- **Sections come from the content, layout comes from the reference or base (locked 2026-12-20).** Start every page from the approved reference/base code and keep its section layouts: that is what makes the result as good as the inspiration. **With a reference or base:** do not invent layouts; keep theirs. **From scratch (no reference, no base):** you do design the layouts and sections yourself, in the shape and mock steps (`/impeccable shape`, the approved mock, `DIRECTION-BRIEF.md`), and once Hadi approves the mock those layouts are locked and reused like a reference. Either way, for each block of `content/<slug>.json`, pick the section that fits it best and fill it; adapt item counts to the real items (7 services = 7 cards), delete sections with no content, add variants of existing sections where needed. Never pour content into a layout that does not fit.
- **Precedence of locked decisions:** the full order is in `references/stack-and-state.md`. In short: Hadi change log, these rules, `SCOPE.md`, `SITEMAP.json`, brand kit and `DESIGN.md`, the reference or base, the approved mock, then module text. No later step overrides an earlier lock without a written change in the log.
- **Forms, always, in every project:** one question at a time, a progress bar at the top, an inline thank-you at the end (no redirect). Every form, including contact, booking and quote forms.
- **CTA text is a marketing action, never the channel.** Write "Book your visit", "Get your free quote", "Claim your discount" and so on; the destination (WhatsApp, phone, form) is the adapter's job and may show as a small secondary line. Never label a button "WhatsApp" or "Call" alone.
- **Regulated trades:** never state a regulation from memory; read the official text first (`references/regulated-trades.md`).
- **Never invent** reviews, ratings, prices, awards, credentials or guarantees. Mark any assumed fact on the page and in the handoff. Regulated trades (medical, legal, dental, financial): follow local ad rules (Dubai: DHA), no outcome claims, no unearned "specialist".
- **Never publish.** Preview only. No deploy, DNS or go-live until Hadi says yes for that exact version.
- **The look is chosen per trade and per client; never reuse the previous project's fonts and palette unless the client asked for a sibling.** In `/smart-website:style`, pick the look archetype FIRST from `references/looks.json` (`clinical-calm`, `editorial-warm`, `industrial-bold`, `electric-loud`, `rustic-craft`, `modern-minimal`, `bright-playful`, `luxury-dark`, `precision-mono`) before picking fonts or colours, record it in `private/LOOK.json` (`cards.mjs look`), and pass `scripts/check-distinct.mjs` (receipt `look-distinct`, differing on at least 3 of 5 axes from `references/builds-registry.json` and `docs/previous-looks.json`, unless Hadi records `"sameFamily": true` with a card and quote). Calm/restrained is the bar for clinical and editorial archetypes; loud, saturated, mascot-led looks (`electric-loud`, `industrial-bold`, `bright-playful`) are equally valid and scored on their own `loud` tone bar in `references/scoring-rubric.md`.
- **Flexible brand surfaces (no fixed five-surface cage).** `DESIGN.md` `tokens:` defines at least THREE `--s-<name>` surfaces tailored to the brand (each with `--s-<name>-text`, `-muted`, `-border`, `-accent`) and a `default-surface:` key; `RHYTHM.md` and `SECTION-MAP.json` may only use defined surfaces. Legacy five-surface (`--s-dark`, `--s-light`, `--s-tint`, `--s-band`, `--s-image`) and legacy `colors:` files remain accepted so clinical-calm projects keep working unchanged.
- **Banned fonts** unless the client has a written exception in the project's `CONTEXT.md` and `DESIGN.md` (client exceptions live in the project, never in this skill): Inter, Geist, Poppins, Space Grotesk, Plus Jakarta Sans, Manrope, DM Sans, Outfit, Sora, Instrument Serif. Condensed caps, slab, rounded, grotesque and mono Fontsource families such as Saira, Barlow Condensed, Oswald, Bitter, Fredoka, Bricolage Grotesque and JetBrains Mono are allowed. Pass a client exception to the audit with `--allow "<font>,<font>"`; `lint-tokens.mjs` and `state.mjs` read written exceptions from `DESIGN.md` and `CONTEXT.md`.
- **One radius pair (`--radius-surface`, `--radius-control`; full round only for pills, avatars and floating buttons), one type scale, two fonts max.** Why: it is the cheapest way to look intentional.
- **Code build, Cloudflare host.** One page per service. Inline thank-you on forms. A city page only when it can be truly local.
- **Real client photos and logo are placed directly; only missing images go through the council hand-off to Codex** on Hadi's PC, in one batch. Keep a slot-to-asset manifest (source, permission, alt text, focal point). Council is also used for brand ideas and QA, at fixed points only, never twice for the same check.
- **Chrome control** to look at pages, **Firecrawl** to research, **Playwright** (`scripts/audit-page.mjs`) to measure.
- Passwords and logins are never typed or committed. Raw client material goes in `private/`, git-ignored before the first commit.
- Every project has interlinked context files: `AGENTS.md` (hub with a file map), `CLAUDE.md` (`@AGENTS.md`), `CONTEXT.md`, `PRODUCT.md`, `DESIGN.md`, `WORKFLOW.md`.

## Receipts: nothing ran unless a receipt says so

**Where the commands run.** Every `node scripts/...` line below is relative to the skill folder; once `install-hooks.mjs` has run, the same scripts sit in the project at `.smart-website/` and that copy is the one the doors use. Run from the project root so `private/` is found.

Every sub-skill and script a phase relies on leaves a receipt: `node scripts/run-skill.mjs`. Receipts live in `private/receipts/`, record skill, command, version, args, start and end, files read and files written with SHA-256, and exit status. `gate.mjs` checks the receipts a phase needs and re-hashes the outputs. A missing receipt fails the gate. A file edited by hand after its receipt fails the gate (`hash differs`); the only way forward is the owner skill again, or a new receipt with `--reason`, which is listed as a hand edit in `gate.mjs status` and the handoff. Receipts are matched against `scripts/registry.mjs`: each id has an allowed skill, a required mode and, for scripts, a command that must be the real script (`--exec "echo ok"` is refused; a slash-skill receipt needs `--begin` and non-empty `--writes`). `gate.mjs done <n> --backfill "<reason>"` exists only to import an old project: it stamps BACKFILLED, NOT VERIFIED in red, **the build door stays shut while gates 3, 4 or 5 are backfilled**, and a project with any backfilled gate cannot reach phase 9 or merge. Never say a step ran unless its receipt exists; `gate.mjs status` prints receipts per phase.

**How to call a sub-skill (slash skills such as Impeccable run in the agent, so there are three steps):**
1. `node scripts/run-skill.mjs --begin <skill> <command> --id <receipt-id>`
2. Run the sub-skill with the Skill tool (never freehand, never by typing its output file yourself).
3. `node scripts/run-skill.mjs <skill> <command> --id <receipt-id> --writes <outputs> --version <skill version from private/tools.json> --ran-by <gemini|codex|claude>`; refused if an output is missing or older than step 1. Impeccable receipt ids carry their stage: `impeccable-<command>-<stage>` (for example `impeccable-typeset-pass`).
Scripts run in one step: `node scripts/run-skill.mjs smart-website <name> --id <receipt-id> --exec "node scripts/<script>.mjs ..." [--writes ...]`. A failed run writes a failed receipt that gates ignore. Honest limit: a receipt proves the outputs were produced inside the recorded window and are unchanged; the gate's schema, lint and measurement checks catch the rest.

## The gates stand at the doors, not only in the checklist
`node scripts/install-hooks.mjs` (phase 0, once per project) copies the gate scripts to `.smart-website/` and wires three doors: a git `pre-push` hook (`gate.mjs guard push`), an npm `prebuild` script (`gate.mjs guard build`, so `npm run build` stops while gates 0 to 5 are not verified) and `gate.mjs guard merge` (run by `council-gate.mjs merge` and by CI). Commit `.smart-website/` so CI runs the same version. A guest agent (Codex, Gemini) that builds in a worktree hits the same doors.

**Start every session with `node scripts/state.mjs show`.** It prints the skill version and path, stack, lane, scope, which gates are done and the next step. The version is pinned in `private/project-state.json` at phase 0; a different skill version, or a second copy of the skill, closes every gate until you run `state.mjs accept` on purpose. `state.mjs sync` rewrites the STATE block at the top of `WORKFLOW.md` from the real files, so `AGENTS.md`, `CONTEXT.md` and `WORKFLOW.md` cannot disagree about the stack, lane or scope.

## One owner per job (two skills never own the same output)
| Job | Owner | Command | Output | Receipt id |
| --- | --- | --- | --- | --- |
| Tool and seat check | smart-website | `scripts/check-tools.mjs` | `private/tools.json` | `tool-check` |
| Product context | Impeccable | `init` | `PRODUCT.md` | `impeccable-init-style` |
| Brief for the site, then for each page | Impeccable | `shape` | `private/SHAPE-site.md`, `private/SHAPE-<slug>.md` | `impeccable-shape-site`, `impeccable-shape-<slug>` |
| Design system file | Impeccable | `document` | `DESIGN.md` (+ `.impeccable/design.json`) | `impeccable-document-style` |
| Tokens in code | Impeccable | `extract` | `src/styles/tokens.css` | `impeccable-extract-home` |
| Critique | Impeccable | `critique` | `private/critique-N.md` | `critique-N` |
| Detector | Impeccable | `detect` | `private/detect-N.json` | `detect-N` |
| The pass (propose only) | Impeccable | `typeset` ... `polish` (nine) | `private/pass/<name>.patch` + before/after pictures | `impeccable-<name>-pass` |
| Polish, harden, clarify | Impeccable | `polish`, `harden`, `clarify` | build files | `impeccable-polish-finish`, `-harden-finish`, `-clarify-finish` |
| Client brief | smart-website | `check-brief.mjs`, `cards.mjs` | `private/brief-form.json`, `private/brief-check-*.json`, `private/cards/*.json` | `brief-form`, `brief-check-<stage>`, `brief-coverage` |
| Content completeness, links | smart-website | `check-content.mjs`, `check-links.mjs` | `private/content-check.json`, `private/check-links.json` | `content-check`, `check-links-N` |
| Look archetype & distance check | smart-website | `cards.mjs look`, `check-distinct.mjs` | `private/LOOK.json`, `docs/previous-looks.json` | `look-distinct` |
| Slop checker (ONE) | Hallmark `sloplint.mjs` or Taste gate | its own command | `private/checker.md` | `checker` |
| Competitors, brief | smart-website | research | `private/COMPETITORS.md`, `brief.md` | `research-competitors` |
| Sitemap, content, section map | modules `sitemap-builder`, `website-pass` | instructions only | `SITEMAP.json`, `content/*.json`, `SECTION-MAP.json` | `sitemap-builder`, `website-pass` |
| Images, icons, 3D | council hand-off to Codex | `scripts/council-gate.mjs` | `private/ASSET-MANIFEST.json` | `assets`, `mock-images` |
Modules never call these commands; they are plain instructions. The order lives only in the phase list below.

## Tone and replies
- The first reply to any message is 20 words or fewer and names the first step.
- Plain short English. Cards ask one question. A yes covers only the exact version shown (the gate stores file hashes of what he approved; a changed file voids the yes).
- Before and after: show crops with three plain lines (what was off, what changed, why it looks better).
- Keep an honest log in `WORKFLOW.md`, including a `## What we skipped and why` section. It must be empty at handoff.
- Preview servers: start them detached and re-check the port before every screenshot; a dead server produced stale pictures twice. Linux and Mac: `setsid nohup <cmd> > private/server.log 2>&1 &`. Windows PowerShell: `Start-Process -WindowStyle Hidden -FilePath npm.cmd -ArgumentList 'run','preview' -RedirectStandardOutput private/server.log`. Never show a screenshot taken while the port is dead.

## How to ask

Every question is ONE button card (up to 4 options, 2 to 4 buttons, my pick first, marked "(Recommended)", one line of consequence each). Research first so the buttons are real answers; never ask what you can find yourself or what a file already answers. One card at a time; wait for the answer. Never put several questions, a numbered list, a table of options or a long message in front of a card. Where there is no card tool, ask one short question and stop. After the confirm gate in phase 4, ask nothing except the visual approvals and the cards the commands list. State all assumptions once, in the handoff. Check a draft with `node scripts/check-reply.mjs <file>`.

## Commands (the phases, one command each)

Each phase is its own command, like `/impeccable polish`. A command file holds: what it does in 3 lines, the gate it opens, the receipts it needs, the exact sub-skill commands it calls and who runs them, and the questions it asks (one card each). The long phase text lives in `commands/<name>.md` of the plugin; nothing was dropped in the move (CHANGELOG.md lists every moved rule).

| Command | Gate | What it does | Impeccable commands it calls |
| --- | --- | --- | --- |
| `/smart-website:setup` | 0 | pin version, doors, tool check incl. real Gemini test, fallback decision, project rules | none |
| `/smart-website:lane` | 1 | template, reference or scratch | none |
| `/smart-website:research` | 2 | research, `docs/CLIENT-BRIEF.md` verbatim, form check, `brief.md` with sources | none |
| `/smart-website:style` | 3 | init, look archetype, shape (site), hero options, style sheet picture, DESIGN.md, distance check | init, shape, document |
| `/smart-website:plan` | 4 | sitemap, content JSON, section map, content completeness | none |
| `/smart-website:mock` | 5 | brief check, images, mock pictures Hadi approves | none |
| `/smart-website:home` | 6 | build Home only | shape (per layout), craft or design, extract |
| `/smart-website:score` | 7 | measure, critique, fix the three biggest gaps, repeat | detect, critique, audit |
| `/smart-website:pass` | 7 | nine propose-only commands on Home, one card per proposal | typeset, layout, colorize, animate, delight, distill, adapt, optimize, polish |
| `/smart-website:finish` | 8 | polish, harden, clarify, brief check, one export, each check once | polish, harden, clarify (document, extract if tokens changed) |
| `/smart-website:handoff` | 9 | final look, HANDOFF.md, one read-aloud message, client items | none |
| `/smart-website:pages` | after 9 | Home approved with client feedback, then every other page from the same design | craft or design, shape (new layouts only) |
| `/smart-website:status` | none | where the project stands, held commands, next command | none |

**Order (default for every project: Home first):** setup, lane, research, style, plan, mock, home, score, pass, finish, handoff; then, once Hadi approves Home with the client's feedback in hand, pages (plan, score, finish, handoff for the new pages only). Inner pages never get their own redesign and never run the pass. Gates apply to Home until `gate.mjs pages-open`; pages not built yet stay in `private/later.md` and are not linked.

**`/smart-website` with no argument:** run `node scripts/state.mjs show`, tell Hadi in one line where the project stands, and start the command named on the `Next command:` line. With an argument (`/smart-website:style`) run that command; the gate still refuses it if an earlier gate is open.

**Impeccable commands, one stage each:** `references/impeccable-stages.md` assigns every Impeccable command to one stage or marks it NOT USED; `scripts/registry.mjs` enforces it (stage in the receipt id, for example `impeccable-typeset-pass`). Gemini runs them, always; the fallback chain (Gemini, Codex, Claude) is decided in `:setup`, and every receipt stores who really ran the command.

**Gate protocol (hard, no exceptions).** Every phase ends with `node scripts/gate.mjs done <n>` and begins with `node scripts/gate.mjs check <n>`. Every gate has five parts: required receipts, required files with schema checks, measurable checks, a named human approval where needed (exact version, stored as file hashes) and a log entry with the commit hash. The script verifies the receipts and the phase output files and re-hashes them, appends to `private/phase-log.jsonl` and `WORKFLOW.md`, and refuses a later phase until every earlier one is logged done. If a gate is closed, do the missing work; never skip or edit the log by hand. Phase 0 and 1 are logged the same way (`done 0`, `done 1 --lane base|reference|scratch`). Run `gate.mjs status` to see where the project stands and tell Hadi in one line.

State lives in `WORKFLOW.md` (schema in `references/stack-and-state.md`). Resume at the first incomplete gate. Tell Hadi in one line which phase and what happens next.

## Change rules (late briefs, feedback passes, deferred work)
- **Late client brief.** When new requirements arrive after the look is approved, the approved style sheet and mocks stay locked. Write the change in `SCOPE.md` and the change log. If the page count jumps by more than two times, offer `Scope: home-first` and park the rest in `private/later.md`. Only a section that changed in layout or order reopens its visual approval (the gate voids phase 5 only when the in-scope section order or count changes); say which pictures need a new yes.
- **Feedback pass (the usual way a build really goes).** Hadi's feedback arrives in many small rounds. After every pass, before showing anything: `node scripts/lint-tokens.mjs`, `node scripts/check-cohesion.mjs tokens`, and a screenshot at 1440 and 390 taken with the server confirmed alive. Do not re-run whole phases for a tweak. Log what changed in `WORKFLOW.md` in one line and record deliberate reversals ("colour changed back") so they are not undone later.
- **Deferred mobile.** If Hadi says mobile comes later, write `Mobile: deferred` in `WORKFLOW.md`. Gate 7 and 8 still require the phone checks before export; deferring moves them, it never removes them.
- **Project taste lives in the project.** Choices such as dark opening and closing sections, a giant footer name, no outline frames or a font exception are written in that project's `DESIGN.md` and `RHYTHM.md` (`Rhythm edges: open dark, close dark`), not enforced globally.
- **Resuming.** New session, new machine or a hand-off to Codex or Gemini: run `node scripts/state.mjs show`, read `WORKFLOW.md`, resume at the first open gate. Work that happened outside the gates (a pre-skill build) is imported with `--backfill` and re-done with receipts before the build door opens.

## Modules

Detailed sub-processes, read when their phase starts. They are plain files (`MODULE.md`), not commands. Where a module's text conflicts with this file or `references/stack-and-state.md`, those win; most modules start with a contract block saying so. Ignore any mention of contracts, onboarding apps, Pastel rounds or upsell.

| Phase | Module | Purpose |
| --- | --- | --- |
| 2, 5 | `modules/feel-creation` | Rebuild structure, rhythm and motion of a live site or video |
| 2, 7 | `modules/reference-clone` | Measure a reference image; `sbs.mjs` side-by-side crops; `diff.mjs` regression |
| 4 | `modules/sitemap-builder` | Page set, sections, keyword, action |
| 4 | `modules/website-pass` | Business facts into per-page content and SEO |
| 5 | `modules/brand-kit` | Colors, fonts, radius, buttons, icons; `sheet.mjs` icon contact sheet |
| 5 | `modules/design-mocks`, `design-variant-images` | Page mocks, alternative section directions |
| 5, 6 | `modules/media-gen` | Image and video prompts for the project |
| 6 | `modules/setup-website-project` | Scaffold, tokens, chrome, contact adapter, Cloudflare config |
| 6 | `modules/stack-migrate` | Move an existing project onto the standard stack |
| 8 | `modules/site-qa`, `hunt-hidden-errors` | The single QA pass and the deep error hunt |
| 8 | `modules/launch-site` | SEO and AEO, analytics, preview checks (website parts only) |
| any | `modules/locallink`, `cleanse-repo`, `update-context`, `push-everything`, `audit-run-logs` | Preview link, cleanup, context refresh, safe commit and push (secret and `private/` guard), recurring-mistake log |

## Files

- `references/stack-and-state.md`: stack, state, file chain, contact adapters, tools, template export.
- `references/principles-library.md`: open library of feature questions; Hadi adds new principles over time.
- `references/regulated-trades.md`: verified rules for medical, dental, legal and financial trades; never state a rule from memory.
- `references/wording-rules.md`, `references/build-lessons.md`, `references/council-rules.md`: banned UI words, the Rambrij build lessons with their checks, and the Codex/Gemini hand-off rules.
- `scripts/run-skill.mjs`, `check-tools.mjs`, `lint-tokens.mjs`, `check-rhythm.mjs`, `check-buttons.mjs`, `council-gate.mjs`: receipts, tool check, token and wording lint, rendered rhythm check, button and accent check, hand-off gate.
- `references/cohesion.md`: the cohesion rules (rhythm map, surface tokens, one grid, one card, states, fluff budget, cut-first, required sections, asset-per-card).
- `references/reviews-pattern.md`: the reviews data, consent and hiding rules.
- `scripts/check-cohesion.mjs`, `scripts/preview-check.mjs`: cohesion checks and the per-push check.
- `references/copy-rules.md`: banned phrases, Arabic and RTL, copy limits.
- `references/content-json-prompt.md`: the content JSON prompt (from a community video), adapted to our rules.
- `scripts/validate-slots.mjs`: validates content against a base `slots.schema.json` before building.
- `references/style-sheet.md`: what the style sheet must contain and how it is logged.
- `scripts/gate.mjs`: the hard phase gates, the log and the doors (`guard build|push|merge`). `scripts/registry.mjs`: which skill and command may make each receipt. `scripts/state.mjs`: version pinning and the generated state block. `scripts/install-hooks.mjs`: wires the doors. `scripts/set-lane.mjs`: the lane receipt output. `scripts/selftest.mjs`: tries to cheat every gate; run after any script change. `CHANGELOG.md` (repo root): what changed in each version.
- `references/base-templates.md`: base templates with content slots, the fast premium route.
- `references/scoring-rubric.md`: anchored scores, Floor checks, loop exit.
- `references/quality-gallery.md`: the bar for a 10.
- `references/course-design-rules.md`: design rules from the Zera Studio course.
- `references/premium-standards.md`, `references/prompts.md`: Hadi's standards and reusable build, redesign and fix prompts.
- `scripts/audit-page.mjs`: the measuring harness for phases 7 and 8.
- `references/impeccable-stages.md`: every Impeccable command, its one stage, who approves. Enforced by `scripts/registry.mjs`.
- `references/content-checklist.md`, `scripts/check-content.mjs`: what a local-business site must say; `references/claims-vocab.json` lists the general claim words the brief check watches, `references/claims-vocab-health.json` the clinic words (loaded only for a health or regulated trade, named in `SCOPE.md`), and the project adds its own in `docs/claims-vocab.json`.
- `references/looks.json`, `references/builds-registry.json`, `scripts/check-distinct.mjs`, `scripts/surface-lib.mjs`: look archetypes by trade (calm and loud), earlier-build registry, five-axis distance check (`look-distinct`), and shared flexible-surface parser.
- `scripts/check-brief.mjs`, `scripts/cards.mjs`, `scripts/check-links.mjs`, `scripts/check-reply.mjs`, `scripts/probe-gemini.mjs`: the brief check, card records (including `look` and `same-family`), link check, one-question check, the real Gemini test.
- `scripts/run-impeccable.mjs`: the one way an Impeccable command is run. It picks the runner (Gemini, else the one recorded fallback), runs `:pass` commands in a throwaway copy of the project, makes the before and after pictures and the patch, marks a no-visible-change proposal "no card needed", and writes `ranBy` itself.
- `scripts/export-site.mjs`, `scripts/export-lib.mjs`: cut the export record (build digest plus commit) that gate 8 re-checks, gate 9 stores next to Hadi's yes, and the release door verifies (`gate.mjs export-check`).
- `commands/*.md` (plugin root): the phase commands.
