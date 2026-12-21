---
name: smart-website
description: One workflow that builds a premium, award-level local-business website in code, from a reference (image or link), from scratch with no reference, or from a saved template. Researches the business and competitors first, asks short button questions one at a time, builds with Impeccable as the design boss, then runs a scored fix loop with real measurements until the site is genuinely good, fast, ranks locally and converts. Website creation only: no contract, onboarding or upsell. Use this whenever the user says smart-website, build a website, build a site for a client, recreate this inspiration or reference, make a site from scratch, start from a template, or redo a site, even if they do not name the skill.
---

# /smart-website

Goal: a site that looks awards-level, loads fast, ranks in local search, says what the business does on the first screen, has a real call to action on every screen, and grows the client's revenue. Quality comes first; speed comes from AI doing the work, never from skipping a check.

Taste is the product. The loop trains it: **research, break down, build, score with evidence, fix, repeat.** Hadi judges looks only; the numbers and files are the agent's job.

Read `references/stack-and-state.md` before phase 0. It holds the stack, file chain, precedence, contact adapters and tool checks that every phase relies on.

## Ground rules (and why)

- **Plain, short English.** Hadi may write in Malayalam and English. Always answer in simple English.
- **Hadi approves pictures only:** the hero options, the mock and the final look. Never ask him to approve files, JSON or code. Every gate is a hard stop: write `GATE: waiting for Hadi's yes`, wait, and record the exact version he approved. A yes for one version does not cover the next. **A yes in his own words counts** (he often answers in chat, not on the card): log it with `gate.mjs done <n> --approved "<version>" --approved-quote "<his words>" [--approved-ref "<date or message id>"]`; the gate stores the hashes of the pictures he saw. "I think I approved it, don't do anything" is a HOLD: do not advance, do not log. Ask once for a clean yes. Why: he cannot judge taste from files, approvals tied to a version stop drift, and a withdrawn card once left gate 5 unlogged.
- **Impeccable is the design boss.** Never run two builder skills on the same page; they pull in different directions. Taste skill gives the fact-based brief and, if needed, its finish gate. Hallmark's theme library is not used.
- **One checker, once** (phase 8): Hallmark's `sloplint.mjs` if it runs on its own, else Taste's gate. Record the choice in `WORKFLOW.md`. Why: two checkers waste time and disagree.
- **Sections come from the content, layout comes from the reference or base (locked 2026-12-20).** Start every page from the approved reference/base code and keep its section layouts: that is what makes the result as good as the inspiration. **With a reference or base:** do not invent layouts; keep theirs. **From scratch (no reference, no base):** you do design the layouts and sections yourself, in the shape and mock steps (`/impeccable shape`, the approved mock, `DIRECTION-BRIEF.md`), and once Hadi approves the mock those layouts are locked and reused like a reference. Either way, for each block of `content/<slug>.json`, pick the section that fits it best and fill it; adapt item counts to the real items (7 services = 7 cards), delete sections with no content, add variants of existing sections where needed. Never pour content into a layout that does not fit.
- **Precedence of locked decisions:** the full order is in `references/stack-and-state.md`. In short: Hadi change log, these rules, `SCOPE.md`, `SITEMAP.json`, brand kit and `DESIGN.md`, the reference or base, the approved mock, then module text. No later step overrides an earlier lock without a written change in the log.
- **Forms, always, in every project:** one question at a time, a progress bar at the top, an inline thank-you at the end (no redirect). Every form, including contact, booking and quote forms.
- **CTA text is a marketing action, never the channel.** Write "Book your visit", "Get your free quote", "Claim your discount" and so on; the destination (WhatsApp, phone, form) is the adapter's job and may show as a small secondary line. Never label a button "WhatsApp" or "Call" alone.
- **Regulated trades:** never state a regulation from memory; read the official text first (`references/regulated-trades.md`).
- **Never invent** reviews, ratings, prices, awards, credentials or guarantees. Mark any assumed fact on the page and in the handoff. Regulated trades (medical, legal, dental, financial): follow local ad rules (Dubai: DHA), no outcome claims, no unearned "specialist".
- **Never publish.** Preview only. No deploy, DNS or go-live until Hadi says yes for that exact version.
- **Banned fonts** unless the client has a written exception in the project's `CONTEXT.md` and `DESIGN.md` (client exceptions live in the project, never in this skill): Inter, Geist, Poppins, Space Grotesk, Plus Jakarta Sans, Manrope, DM Sans, Outfit, Sora, Instrument Serif. Pass the exception to the audit with `--allow "<font>,<font>"`.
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
3. `node scripts/run-skill.mjs <skill> <command> --id <receipt-id> --writes <outputs> --version <skill version from private/tools.json>`; refused if an output is missing or older than step 1.
Scripts run in one step: `node scripts/run-skill.mjs smart-website <name> --id <receipt-id> --exec "node scripts/<script>.mjs ..." [--writes ...]`. A failed run writes a failed receipt that gates ignore. Honest limit: a receipt proves the outputs were produced inside the recorded window and are unchanged; the gate's schema, lint and measurement checks catch the rest.

## The gates stand at the doors, not only in the checklist
`node scripts/install-hooks.mjs` (phase 0, once per project) copies the gate scripts to `.smart-website/` and wires three doors: a git `pre-push` hook (`gate.mjs guard push`), an npm `prebuild` script (`gate.mjs guard build`, so `npm run build` stops while gates 0 to 5 are not verified) and `gate.mjs guard merge` (run by `council-gate.mjs merge` and by CI). Commit `.smart-website/` so CI runs the same version. A guest agent (Codex, Gemini) that builds in a worktree hits the same doors.

**Start every session with `node scripts/state.mjs show`.** It prints the skill version and path, stack, lane, scope, which gates are done and the next step. The version is pinned in `private/project-state.json` at phase 0; a different skill version, or a second copy of the skill, closes every gate until you run `state.mjs accept` on purpose. `state.mjs sync` rewrites the STATE block at the top of `WORKFLOW.md` from the real files, so `AGENTS.md`, `CONTEXT.md` and `WORKFLOW.md` cannot disagree about the stack, lane or scope.

## One owner per job (two skills never own the same output)
| Job | Owner | Command | Output | Receipt id |
| --- | --- | --- | --- | --- |
| Tool and seat check | smart-website | `scripts/check-tools.mjs` | `private/tools.json` | `tool-check` |
| Product context | Impeccable | `init` | `PRODUCT.md` | `impeccable-init` |
| Brief for the site, then for each page | Impeccable | `shape` | `private/SHAPE-site.md`, `private/SHAPE-<slug>.md` | `impeccable-shape-site`, `impeccable-shape-<slug>` |
| Design system file | Impeccable | `document` | `DESIGN.md` (+ `.impeccable/design.json`) | `impeccable-document` |
| Tokens in code | Impeccable | `extract` | `src/styles/tokens.css` | `impeccable-extract` |
| Critique | Impeccable | `critique` | `private/critique-N.md` | `critique-N` |
| Detector | Impeccable | `detect` | `private/detect-N.json` | `detect-N` |
| Polish, harden, clarify | Impeccable | `polish`, `harden`, `clarify` | build files | `impeccable-polish`, `-harden`, `-clarify` |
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

Button questions (up to 4 per popup, 2 to 4 buttons, my pick first, marked "(Recommended)"). Research first so the buttons are real answers. Never ask what you can find yourself. Ask business questions **one at a time**. No popup tool: short numbered questions. After the confirm gate in phase 4, ask nothing except the visual approvals. State all assumptions once, in the handoff.

## Phases

**Gate protocol (hard, no exceptions).** Every phase ends with `node scripts/gate.mjs done <n>` and begins with `node scripts/gate.mjs check <n>`. Every gate has five parts: required receipts, required files with schema checks, measurable checks, a named human approval where needed (exact version, stored as file hashes) and a log entry with the commit hash. The script verifies the receipts and the phase output files and re-hashes them, appends to `private/phase-log.jsonl` and `WORKFLOW.md`, and refuses a later phase until every earlier one is logged done. If a gate is closed, do the missing work; never skip or edit the log by hand. Phase 0 and 1 are logged the same way (`done 0`, `done 1 --lane base|reference|scratch`). Run `gate.mjs status` to see where the project stands and tell Hadi in one line.

### Receipts each phase needs (the full order, in one place)
`R` = `node scripts/run-skill.mjs`. For a slash sub-skill use the three-step form (begin, run, finish). For a script use `--exec`.
| Phase | Receipts (id: what makes it) |
| --- | --- |
| 0 | `tool-check`: `R smart-website tool-check --id tool-check --exec "node scripts/check-tools.mjs" --writes private/tools.json`. Stop if a required sub-skill or command is missing. Write the `Council seats:` line and every optional fallback in `WORKFLOW.md`. |
| 1 | `lane`: `R smart-website lane --id lane --exec "node scripts/set-lane.mjs <lane>" --writes private/lane.txt`. "Home first" is a scope, not a lane: write `Scope: home-first` in `SCOPE.md`; gates then cover Home only (shape receipts, section map, content, mocks, build) and the other pages wait in `private/later.md`. |
| 2 | `research-competitors` (writes `private/COMPETITORS.md`, at least 3 ranked sites), `reference-breakdown` (reference lane; `BREAKDOWN.md` table of every section: job, surface, spacing, plus band colours, stagger, gaps, button style, footer structure, review layout, FAQ open colours, keep/change/drop). `brief.md` schema: business, audience, services, fees, hours, main action, constraints, assumptions. |
| 3 | In this order: `impeccable-init` (PRODUCT.md), `impeccable-shape-site` (private/SHAPE-site.md), `style-sheet-image` (picture of tokens, every button fill and state, chips, cards, form step, header, footer, motion timings), `impeccable-document` (DESIGN.md with a `tokens:` frontmatter, the source of truth). Ban list, radius pair and hex-outside-tokens are checked by `lint-tokens`. Approval: `done 3 --approved "<version>" --approved-quote "<his words>"` stores the picture hash (base lane has no phase 3 approval). |
| 4 | `sitemap-builder`, `website-pass` (content JSON, `references/content-json-prompt.md`), `rhythm` (`R smart-website rhythm --id rhythm --exec "node scripts/check-cohesion.mjs rhythm" --reads RHYTHM.md`; the check only reads RHYTHM.md, and the gate fails if RHYTHM.md is edited after the check ran). `SECTION-MAP.json` rows carry `word_budget` and `elements`. Required-sections checklist signed off. |
| 5 | `mock-images` (council to Codex, one batch), `assets` (every card slot filled), `approval` (`done 5 --approved "<mock version>" --approved-quote "<his words>"`; hashes of the mocks, per-section side-by-side images in `private/sbs/` at 1440 and 390, rhythm strip). A changed section order or count voids the approval. |
| 6 | `impeccable-shape-<layout>` **once per distinct layout** (pages that share a layout name it in `SITEMAP.json` as `"layout"`; no `layout` means one per page; `home-first` means Home only), `impeccable-extract`, `build`, `lint-tokens`. Also no console errors and no overflow at 1440 and 390. **Base lane** (`--lane base`): phase 3 needs `impeccable-init` and `private/BASE.json` (`{"base","preset"}`); phase 4 needs `website-pass` and `slots-validated` (`R smart-website slots-validated --id slots-validated --exec "node scripts/validate-slots.mjs --schema templates/<base>/slots.schema.json"`); phase 5 needs `approval` of `private/populated/` screenshots; phase 6 needs `build` and `lint-tokens`. No style sheet, mocks or per-page shape. |
| 7 (each round N) | `detect-N` (output `private/detect-N.json`, each finding fixed or accepted with a reason), `audit-page-N`, `critique-N`, `score-N` (`private/score-N.md`, cohesion lines), `check-rhythm-N`, `check-buttons-N`, `lint-tokens-N`. |
| 8 | In this order: `impeccable-polish`, `impeccable-harden`, `impeccable-clarify` (all code changes), `lint-tokens-final`, `checker` (ONE: Hallmark or Taste), `lighthouse`, `contact-test`, `export` (private/EXPORT.json and `private/export-shots/` of that exact export). `modules/site-qa` and `modules/hunt-hidden-errors` are checklists read during these steps; they call nothing. |
| 9 | `handoff` (`HANDOFF.md` lists accepted findings, assumptions, open client items, hand edits, and every skipped or backfilled step, which must be none). |

State lives in `WORKFLOW.md` (schema in `references/stack-and-state.md`). Resume at the first incomplete gate. Tell Hadi in one line which phase and what happens next.

### 0. Setup check (tools, not questions)
First: `node scripts/state.mjs init` (pins the skill version and path), `node scripts/install-hooks.mjs` (the doors), and `node scripts/selftest.mjs` once after installing or updating the skill (it tries to cheat every gate and must pass). On Windows the tool check also finds `agy.exe` off PATH and `.cmd` tools such as `codex`.
**Declare the stack once:** `AGENTS.md` gets a `Stack:` line (`astro-static` is the default for new sites; an existing repo keeps the stack it really has, and the line must match `package.json`, which the gate checks). Name the build output folder too (`dist/` for Astro). **Council fit check:** test each seat (Codex, Gemini) on this PC and write `Council seats: codex ok, gemini missing` (the truth) in `WORKFLOW.md`; never promise a hand-off to a missing seat. Both lines are checked by `gate.mjs`.
Run the tool table in `references/stack-and-state.md`: Node, Chrome, Playwright, Impeccable, Taste, Hallmark linter, Lighthouse, ffmpeg, council seat, `gh`. Smoke-test each, record the working command, install what is safe (`npx skills add nutlope/hallmark -g`, `npm i -D playwright`). A missing required tool (Node, Chrome, Impeccable) stops the run with one clear message. A missing optional tool selects its fallback and is written in `WORKFLOW.md`. Ask Hadi to choose "Always allow" on permission prompts so the build runs without interruptions.

### 1. Lane
First popup: "Do you have a template?"
- **Yes (or a qualified base exists for this trade in `templates/index.json`):** base lane (a saved template of page and section layouts; quality first, no time target). Follow the base-lane phase table in `references/base-templates.md` (it replaces phases 3 to 6): research first, fill named slots, validate with `scripts/validate-slots.mjs`, pick a token preset, show the populated Home and service screenshots (Hadi approves), then build and finish. If nothing is qualified, use the standard lane.
- **No:** ask "Do you have a reference?" Yes, image or link / No, create from scratch (Recommended when none) / Show me options from the best competitors.
A finished site becomes a base only after the qualification checks in `references/base-templates.md` (phase 9).

### 2. Main interview, research, brief.md
1. Ask only: business name and city (or Google profile or website link), and the reference (or "none"). Nothing else yet.
2. **Research silently, in parallel:** the business (services, hours, real reviews, team and credentials, logo, colours, photos), the industry words and ad rules, and **competitors**: the top 3 sites ranking for "{main service} {city}" plus 2 best-designed sites in the trade (Firecrawl, then open each in Chrome). Write `private/COMPETITORS.md`: pages, shared sections and trust signals, offers and calls to action, fonts and colours, speed, what they do badly, and a short "how we beat them" list. Never copy their text or images.
3. **The main interview.** Fill the info block from research, then ask only what is still missing, **one question at a time** (business name as branded, industry, phone, full address, primary city, owner first name, Google rating, review count, brand colour hex, services, who the customers are, the main action, anything to say or avoid). A skipped answer is researched. Save everything, as it comes, to **`brief.md`** (the one brief: business, audience, services, proof, offer, main action, brand, constraints, assumptions) and the sanitized facts to `docs/onboarding.json`.
4. **Reference lane:** capture the reference at 1440, 820 and 390 if it is a live site; a single desktop image means tablet and phone follow the course rules. Write `private/reference/BREAKDOWN.md` (sections in order and their jobs, type, spacing, grid, colours, radius, imagery, motion, micro-interactions, the one memorable idea, **the Rhythm** (surface order and the exact band colour used where) and **a keep / change / drop line with a one-line reason for every reference section**, see `references/cohesion.md`) using `references/course-design-rules.md`. Live site or video: `modules/feel-creation`. Image: `modules/reference-clone` (measure only). Keep target images in `private/reference/`.
5. **From-scratch lane:** write `private/DIRECTION-BRIEF.md`: the one idea only this business has, what the visitor came to do and the single main action, 3 sites in the trade and 3 outside it for ideas (never copied), one palette, two fonts, one radius pair and one hero idea, each with a reason. Check it against `references/quality-gallery.md`.
6. Goals in every lane: loads fast, ranks well, says what the business does on the first screen, has a real call to action on every screen, grows revenue.
**Gate:** `node scripts/gate.mjs done 2` (needs brief.md, onboarding.json, COMPETITORS.md and the breakdown or direction brief).

### 3. Init, look, style sheet, DESIGN.md
Run `node scripts/gate.mjs check 3` first.
1. `/impeccable init` on `brief.md` writes `PRODUCT.md` (this is the "init" file). Then `/impeccable shape`. Pick the mode by what the visitor came to do: Persuade (leads and sales, usual for clinics and services), Experience, Operate, Read.
2. **Look and backend popups.** (A) From-scratch lane: three real hero options A, B, C as static HTML rendered to screenshots at 1440 and 390; reference lane: only light, dark or mixed, and accent. Hadi picks by looking. (B) Backend and the one main action: WhatsApp with the form answers prefilled in the chat (default, no server), GHL, or Digital Home (contracts in `references/stack-and-state.md`). (C) Feature ideas: 2 to 4 interactive ideas that fit the trade plus every row of `references/principles-library.md`, in batched popups of up to 4 questions, each with a recommendation; save answers to `brief.md`. (D) Only real gaps (phone, address, hours, prices, photos, booking target).
3. **Style sheet** per `references/style-sheet.md` (brand kit and everything else on one page, including the five surfaces, one grid and spacing scale, one card component and every component state; one blind council direction for fresh eyes; real photos and logo in first). Show Hadi the **picture**. GATE: his explicit yes.
4. `/impeccable document` writes `DESIGN.md` from the approved style sheet. It is kept forever; later work only updates it.
**Gate:** `node scripts/gate.mjs done 3 --approved "<style sheet version>" --approved-quote "<his words>"`.

### 4. Reference, sitemap, content, section map (the mix)
Run `node scripts/gate.mjs check 4` first. No sitemap, no content and no section map means no build, ever.
1. Reference lane: `modules/reference-clone` measures and records the reference sections; from scratch: design the sections from `DIRECTION-BRIEF.md`; base lane: use the base sections.
2. Write `SCOPE.md` from the brief (pages, backend, main action, goals, what is out).
3. `modules/sitemap-builder` writes `SITEMAP.json` (Home, one page per service, About, Contact, privacy, 404). `modules/website-pass` writes `content/site.json` and `content/<slug>.json` for every page using the content JSON prompt in `references/content-json-prompt.md` (benefits first, structure chosen by niche, no styling, no emojis) and `references/copy-rules.md`. Service page: keyword H1, short intro, real sub-services, why choose us, areas served, `tel:` call link, local FAQs for real questions only; fewer than three verified 5-star reviews means no reviews section.
4. **Mix our style onto the reference:** write `SECTION-MAP.json` (`{ "routes": { "<slug>": [ { "section_id", "component", "variant", "source": "reference|base|new", "mobile" } ] } }`). Keep the reference sections that fit, change layouts where the content needs it, add new sections for content the reference has no place for, and set mobile behaviour. Every sitemap section needs a row. Our colours, fonts and radius from `DESIGN.md` apply to all.
5. **Cohesion files (`references/cohesion.md`):** write `RHYTHM.md` (one row per section, surfaces from `DESIGN.md`; run `node scripts/check-cohesion.mjs rhythm`), keep each section within the fluff budget (`elements` in the section-map row, max 4 without a reason), and sign off `private/REQUIRED-SECTIONS.md` (header, footer, reviews per `references/reviews-pattern.md`, FAQ, fees and hours, main action, any tool the brief asks for).
6. Summarise in one short message (facts, keyword, sitemap, section map highlights, fonts, backend, gaps) and ask "Ready to build?" Go (Recommended) / Change something.
**Gate:** `node scripts/gate.mjs done 4` (checks every page has content and every section is mapped).

### 5. Mock and assets (visual approval)
Run `node scripts/gate.mjs check 5` first.
0. **Cut first:** remove 20 percent of the planned elements and log it in `private/CUT-LOG.md`. Then make `private/rhythm-strip.png` (one coloured block per section, in order, at the real surface colours).
1. Real client photos and logo first, listed in `private/ASSET-MANIFEST.json` (source, permission, alt text, focal point). **Every card in the section map gets a custom icon and image now** (each `cards` slot has a manifest row with a file); the Home build is blocked on missing slots. **Image generation is always handed to Codex through the council hand-off skill** (one batch, only for slots without a real photo); if the Codex seat is down, say so and ask Hadi once; do not generate images yourself.
2. Mocks (`modules/design-mocks`) via council to Codex into `private/mocks/`: reference lane 1 Home mock and 1 service mock where content diverges; from scratch 2 variants per page; desktop-only reference: also phone (390) compositions for Home and one service page. Base lane: populated screenshots in `private/populated/` instead.
3. Show Hadi the mocks as **images only** with the reference beside them, **section by section at 1440 and 390** (`modules/reference-clone/scripts/sbs.mjs`), plus the rhythm strip picture. GATE: explicit yes for the mocks and the rhythm strip. The approved mocks lock the section map.
**Gate:** `node scripts/gate.mjs done 5 --approved "<mock version>" --approved-quote "<his words>"`.

### 6. Build
Run `node scripts/gate.mjs check 6` first.
Use `/impeccable design` with the right mode, `SECTION-MAP.json`, the approved mock, `BREAKDOWN.md` or `DIRECTION-BRIEF.md`, the course rules, and the content files. Project setup, tokens, chrome and Cloudflare config come from `modules/setup-website-project` under the contract at its top. Run `/impeccable shape` once per distinct layout first (receipt `impeccable-shape-<layout>`; a page without a `layout` in `SITEMAP.json` is its own layout). Build **all pages**, in layers, never mixed in one prompt: structure, motion, interaction, polish, performance. Build independent sections and service pages in parallel once tokens and chrome are locked. Write copy in ordinary words (taste-copywriting style). Wire the `lib/contact` adapter and its events. Pass the layer exit checks in `references/stack-and-state.md` before the next layer starts. Use only surface and palette tokens (`node scripts/check-cohesion.mjs tokens` must pass), the one grid and the one card component, and run `node scripts/preview-check.mjs --urls <every route> [--allow "<client font exception>"]` before every push. Use the locked section map; content that has no fitting section is resolved with Hadi's mock, not improvised. Never loop: if a layer fails its exit checks twice in a row, stop and show Hadi the one blocker.

### 7. Score and fix loop (the practice loop)
Run `node scripts/gate.mjs done 6` right after the build passes, then `node scripts/gate.mjs check 7`; finish with `done 7` after the exit rules pass.
Read `references/scoring-rubric.md`. Each round:
1. Run `node scripts/audit-page.mjs --urls <every route> --shots --states --sections --out private/audit-N` (screenshots for the first url, Floor checks for all). It captures 1440, 820 and 390 (first screen, scroll checkpoints, full page, flash-at-load) and measures banned or default fonts, contrast, overflow, tap targets, hidden content, reduced motion, console errors, keyboard focus, a real call to action above the fold and anti-slop signals. Score the rubric on Home, one service page and Contact; any Floor failure on any route blocks exit. Distinction on Home must be 8 or more (see rubric).
2. Compare with the target **section by section** (`sbs.mjs`, build crops from `private/audit-N/sections/`, at 1440 and 390): alignment, gap between heading and content, card size, image crop. Add the five Cohesion scores (`references/scoring-rubric.md`), threshold 8 each. Pixel diff only for regions that must match and for regressions.
3. Score every dimension with evidence, and run the Floor checks. Write `private/score-N.md`.
4. Fix the three biggest gaps only (`/impeccable critique`, then `layout`, `typeset`, `colorize` as needed). Re-measure only affected sections and widths.
5. Rounds: 3 by default, up to 2 more only while a named gap is measurably improving. Last round: one blind fresh-eyes review. Exit rules and the failure exit are in the rubric.
Show Hadi the **visual** before and after crops with three plain lines (what was off, what changed, why it looks better). This is how his eye improves.

### 8. Finish (one pipeline, each check once, on one export)
Order: (a) all code-changing work first, in the order of the phase 8 receipts: `/impeccable polish`, `harden`, `clarify`, each with its receipt, using `modules/site-qa` and `modules/hunt-hidden-errors` as checklists (one council pass for the hidden-error hunt, through `scripts/council-gate.mjs`), then `/impeccable extract` and a final `/impeccable document` receipt with `--reason` if `DESIGN.md` must change. (b) Cut the final export and record its id (commit or build hash). (c) Verify that export, once each:
1. The one checker (Hallmark linter or Taste gate, not both). Fix every Floor failure; any fix makes a new export, so rerun only the affected checks.
2. **Leftover sweep:** every page and component for `[` placeholders, "Lorem ipsum", `$[PRICE]`, any previous client's name, city, phone or tracking ID.
3. **Local-search readiness** on the static export, as defined in `references/stack-and-state.md` (route inventory, links, unique titles and descriptions, fact-backed schema, canonicals, preview is `noindex`). Details in `modules/launch-site` (website parts only).
4. **Performance:** Lighthouse mobile once on Home and one service page (reused from `site-qa`; rerun only for a new export): Performance 90+, report LCP, CLS, hero and font transfer bytes, say they are lab results.
5. **Contact route end to end** with the real adapter, including the WhatsApp conversion rules in `references/stack-and-state.md`; test lead arrives or the encoded draft is correct (Arabic and emoji); each event fires once and not on invalid or duplicate attempts.
6. Preview link: `modules/locallink`.
Write `private/EXPORT.json` (`{"id": "<hash>", "checks": {"checker":"pass","leftoverSweep":"pass","localSearch":"pass","lighthouse":"pass","contactRoute":"pass"}}`), then `node scripts/gate.mjs done 8`. Show Hadi screenshots of that same export and record his approval against its id.

### 9. Handoff and template
Run `node scripts/gate.mjs check 9` first (phase 8 needs `private/EXPORT.json` with every check set to pass).
Show Hadi the final **look** (screens). GATE: his explicit yes for that version, logged with `node scripts/gate.mjs done 9 --approved "<export id>" --approved-quote "<his words>"` (the gate hashes `private/export-shots/`). Then, under 250 words: what was built, what was assumed, and "Needs you" (only what tools cannot do: notification email or WhatsApp number check, real photos, domain, publishing, professional review of regulated content). Add "What this industry needed that this skill did not cover." Promote it to a base only if it passes the qualification checks in `references/base-templates.md` and append recurring fixes to the run log (`modules/audit-run-logs`). Final popup: What's next? Final pre-launch check (Recommended) / Design tweaks / Done.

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
