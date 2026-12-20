---
name: setup-website-project
description: Guide and set up any website project — client sites, the user's own agency site/landing pages, funnels, or future SaaS landing pages — from prospecting/project context through homepage sitemap, colors, fonts, design creation, reference-site or screen-recording feel recreation, copywriting, images, refinement, agent instructions, GitHub repo setup, and Cloudflare hosting. Use when the user says project setup, setup this website project, continue this website build, recreate the feel or interaction system of an inspiration website, analyze a website or screen recording for layout and motion, create AGENTS.md, create Claude/Cursor/Windsurf/Antigravity instructions, create GitHub repo, prepare Cloudflare hosting, sitemap, colors, fonts, create design, website copy, images, refinement, or starts a new website/landing page/funnel project.
---

> **/smart-website contract (wins over everything below):** (1) Do not stop for JSON, file or design-system approvals. Hadi approves pictures only (mock, final look). Ignore "never invoke another skill" and "the user runs every skill manually": `/smart-website` calls the skills itself. (2) Stack is `references/stack-and-state.md`: Next.js static export, Phosphor icons, Fontsource, Cloudflare Workers static assets. Ignore OpenNext, Lucide and auto-deploy. (3) Preview only: never deploy or publish unless Hadi says yes for that exact version. (4) The context loader path is `<smart-website skill folder>/modules/setup-website-project/scripts/context.mjs` (usually `~/.claude/skills/smart-website/...`). (5) Missing files (`scripts/audit-run-logs.mjs`, `docs/DESIGN-DIRECTION.md`) are optional; skip them. Use this module for scaffold, tokens, site-data, site chrome, contact adapter and Cloudflare config; skip its manual hand-off gates.


# Setup Website Project

Use this skill inside any new or existing website project — a client's website, the user's own agency site or landing page, a funnel, or a future SaaS landing page. It is not limited to client work.

Goal: guide the user from initial project context to a finished website in an organized sequence. This skill is both a setup skill and a runbook for continuing the website until the site is fulfilled.

## Context Persistence (CONTEXT.md)

`CONTEXT.md` at the project root is the running source of truth for everything gathered and approved in stages A and B. Do not treat it as a final report written once at the end — write to it continuously:

- The moment any detail is confirmed or a gate is approved (project/business context, design system, hero design, content/sitemap), append or update the relevant section of `CONTEXT.md` immediately, before moving to the next sub-step.
- Structure it with clear headings so later stages and future sessions can be pulled from it directly: `## Project`, `## Design System`, `## Hero Design`, `## Sitemap` (populated once the Content JSON is approved, not earlier), `## Media`, `## Status`.
- `## Status` always reflects the current stage/gate and what's approved vs. pending, so a new session (or `$website-pass`, or `$impeccable`) can pick up full context without re-asking.
- When the context loader (`scripts/context.mjs`) is run at the start of a session, read `CONTEXT.md` first and reuse everything already recorded there instead of re-asking the user. Only ask about what's genuinely missing or what the user wants to change.
- Every downstream skill this workflow hands off to (`$website-pass`, `$design-variant-images`, `$impeccable`) should be pointed at `CONTEXT.md` so they inherit the same approved details instead of requiring the user to repeat them.

## Setup / Context Bootstrap

Before proceeding, run the context loader once per session:

```powershell
node ${SMART_WEBSITE}\modules\setup-website-project\scripts\context.mjs
```

`~/.skills/setup-website-project/` is the canonical copy; `.claude/skills/`, `.codex/skills/`, and `.agents/skills/` are junctions pointing at it, so the same script runs identically regardless of which tool's skill path invoked this session.

If the user names a specific folder, or the current working directory is a parent workspace such as `$1000`, run:

```powershell
node ${SMART_WEBSITE}\modules\setup-website-project\scripts\context.mjs --target <project-or-parent-folder>
```

Use the loader output to identify the active project root and its current state. It prints `CONTEXT.md`, `AGENTS.md`, and the main `docs/` files when found. Treat `AGENTS.md` as the operating source of truth and `CONTEXT.md` as the latest handoff/current-state file. If the loader reports multiple candidates or no project context, ask the user which client project to use before editing.

If any printed file is truncated, read the full file directly before making decisions or edits.

## Running inside /smart-website

For GoHayde client sites, `/smart-website` is the master skill and this skill is its build step (phase 6). When `WORKFLOW.md` exists in the project, this section overrides the standalone Core Behavior (manual hand-offs, one-question-at-a-time), the Stage Gate Rule, Intake, Refinement and Cloudflare Deployment Setup below:

- Do not re-run settled gates. Read them instead: `SCOPE.md` (what's in scope), `SITEMAP.json` (pages and section order, replaces deriving the sitemap from C1), `BRAND-KIT.md` (colors, fonts, buttons, icons; replaces the B1 question), `content/<slug>.json` (C1 content per page), `mocks/` (approved design mocks), and the locked `DESIGN.md` from `reference-clone`.
- B2 is already done: `reference-clone` produced the locked `DESIGN.md` for both image and live-site references (live sites are screenshotted first). Skip the route question. If motion cues from a live reference are wanted, run `feel-creation` in analysis-only mode and apply its cues in the motion layer; never build the reference again.
- Record the GHL (or backend) account, form and calendar IDs in `WORKFLOW.md` when provisioning them.
- Your job here is to combine everything: stack (Next.js static export on Cloudflare Workers by default), GitHub repo, per-section components, the content swap per page (website-pass wrapper prompt), every page in `SITEMAP.json` including legal pages and 404, media, AGENTS.md/CLAUDE.md, and Cloudflare deployment.
- Build with the full build prompt in `references/prompts.md` (in the smart-website skill), and fix in layers (structure, motion, interaction, polish, performance) per `references/premium-standards.md`. Restyling a site another tool built: use the redesign-without-breaking prompt.
- Apply each page's content JSON once, to its own route and section IDs only; keep shared header, footer and business schema from the homepage JSON.
- Static export deploy: `output: 'export'`, Wrangler with assets from `out/`. Skip the OpenNext scaffold and `setup-cloudflare.mjs` for a static export. Do not connect Git auto-deploy to the production domain; deploy only to a protected, non-indexed preview (`X-Robots-Tag: noindex`). Production is phase 9.
- Before the first commit, write `.gitignore` with `private/`, `.env*`, `docs/contract*` and `out/`, and move any private file into `private/`. Then the GitHub Repo bootstrap and `push-everything` (which stage everything) are safe; still read the staged list before each push.
- Then hand back to the workflow for `site-qa` (phase 7). Do not show the client anything from here.
- Report the preview deployment ID and build result back to the workflow; do not edit the phase table.

## Core Behavior

- Ask one question at a time.
- Wait for the user's answer after each question.
- Reuse anything the user already answered.
- If the user says `skip`, make the strongest expert assumption and continue.
- Do not over-ask. Ask only what is needed for the current stage.
- Keep the workflow moving stage by stage.
- Before locking any major choice, show a practical recommendation and ask for approval.
- If the user brings an outside prompt for a sub-step, incorporate it into that sub-step.
- If a better dedicated skill exists for a sub-step, tell the user to run it separately or load it when available, then continue after confirmation.
- **Never invoke another skill on this user's behalf from inside this workflow** — not `website-pass`, not `impeccable`, not `design-variant-images`, not `feel-creation`, none of them. This user always runs every downstream skill manually in their own message and pastes the result back. This workflow's job is to prep the input (context, prompts, handoff text), tell the user exactly what to run, then wait — never to call the Skill tool for them or simulate what that skill would output.
- Never delete unrelated files.
- Start repository setup immediately after the project root and business name are known. Do not wait until design, refinement, or deployment.
- Ask for the real business logo and brand marks near the start of every project. Do not invent, redraw, approximate, or silently substitute a text logo when the real logo can be supplied.
- **Whenever an action can be performed directly (starting the dev server, opening a browser to check the result, running a build, reading a file to verify something), just do it — don't ask the user to do it and report back.** This does not override the "never invoke another skill on the user's behalf" rule above — that's specifically about handing off to `website-pass`/`impeccable`/etc., which the user must run themselves. This rule is about ordinary mechanical actions inside this workflow's own scope (verifying a build works, checking the browser, running a script) that the agent is fully capable of doing itself and has no reason to defer back to the user.

## Stage Gate Rule (hard stop, no exceptions)

Niche context lives in A) Project Context and is context-gathering only, with no approval gate. Every sub-step listed under B) Design and C) Customize is its own locked gate:

**B) Design** (purely design — colors, fonts, visual/motion code. Once locked, done forever for the rest of the build):

1. Design system (colors/fonts confirmation + `impeccable init`)
2. Visual design & code (styling only — no content, no sitemap; scope varies by route, see B2)

**C) Customize** (content and media — nothing about visual design happens here, it's all built on top of the locked B system):

1. Content Intake + Content JSON + Website Copy (ask for the user's available content first, then the user runs `website-pass` manually and pastes back the resulting structure/content/copy JSON; replaces separate sitemap and copy gates)
2. Media

For each gate, in order:

- Do the work for that sub-step only.
- **State an explicit self-verdict before asking for approval**: `VERDICT: PASS` if the work genuinely meets this gate's own stated requirements (e.g. B1's confirmed colors/fonts actually used, C1's JSON actually matches what the user pasted with no invented facts), or `VERDICT: NEEDS-CHANGES — <specific gap>` if something is known to fall short. Do not present a `NEEDS-CHANGES` result to the user as if it were finished — fix what's fixable first, and if something can't be resolved without user input, say so plainly rather than passing it through silently. This verdict is a self-check, not a substitute for the user's own approval — both are required.
- **When presenting any notes alongside the verdict** (known gaps, things worth considering, optional improvements spotted along the way), label each one explicitly as a **requirement** (must be resolved before this gate can pass — the reason for a `NEEDS-CHANGES` verdict) or a **suggestion** (optional, the user can take it or leave it without blocking approval). Don't leave the user guessing which notes are blocking and which are just observations.
- Present the result and ask the exact approval question for that sub-step (see that sub-step's own section for its question, or use `Do you approve this <design system/hero design/content/copy/image direction>, or do you want changes?` if none is given).
- Stop and wait for the user's explicit approval (e.g. "yes", "approved", "good", "go ahead") before touching the next sub-step.
- Do not silently continue into the next sub-step just because the current one seems finished or obvious. A sub-step is only "done" once the user has approved it in this conversation.
- If the user requests changes, revise and re-ask approval for that same sub-step. Do not advance until approved.
- Once a sub-step is approved, treat it as locked. Do not redo, re-litigate, or regenerate it later in the same build unless the user explicitly asks to change it.
- This applies without exception to C1 (Content Intake + Content JSON / Website Copy, via the user's manual `website-pass` run) and C2 (Media) — never invoke `website-pass` on the user's behalf, and never assume no media exist and immediately move to generated/stock media. Both require asking a direct question and waiting for the answer, exactly like the design gates do.
- Never batch two or more gates into one turn (for example, do not produce the copy and the media direction in the same response and ask for approval of both at once). This also applies within B2's multi-gate routes (Route 2's clone/paste route, Route 3's shape→craft route): each internal checkpoint (structure approval, shape approval, etc.) is its own stop-and-wait moment, never combined with the one after it.
- **Log every gate the moment it's approved** (and A) Project Context once confirmed, and D) Refinement once the user confirms they're done): run `node <skill-base-dir>/scripts/context.mjs --log-stage "<stage name>" --target <project-root> --note "<one-line summary>"`, adding `--issue "<what went wrong>"` if anything notable broke or had to be corrected during that gate. This is best-effort and non-blocking — if the log write fails for any reason, continue the workflow rather than stopping over it. This log is what lets a later audit pass (see the companion audit-run-logs skill) find recurring problems across projects instead of each one being a one-off.

## Master Workflow

Track the project through these stages:

### A) Project Context

This stage covers any kind of website project: a client's business site, the user's own agency site, a landing page, a funnel, or a future SaaS product. This stage may already be done before the skill starts. Do not force it if the user is already in a project.

1. Identify the project type (client business site / own agency site or landing page / funnel / SaaS landing page / other)
2. Confirm business or product name
3. Confirm project folder
4. Confirm current site or profile if one already exists (current website, Google profile, existing app, etc.)
5. Ask for the real logo files and any official brand marks. Prefer SVG; otherwise accept the highest-resolution transparent PNG or original source file. Record missing assets as pending rather than fabricating them.
6. Create or connect the GitHub repository immediately once the project root and business name are confirmed (see GitHub Repo). Repository creation is part of project bootstrap, not an end-of-project step.
7. **Niche context** (no approval gate — context-gathering only, feeds later stages): business type, location/service area, main offer, target audience, website goal, main conversion action, services/products, trust factors, competitors/inspiration, extra notes. See the "Niche Context" subsection right below for the full question list and the push-back-on-vague-answers rule.

For client projects specifically, also confirm niche and prospect. If the user says the project context is already chosen, accept it and continue.

**For speculative build-then-pitch projects** (a site built unasked, to show a business owner as a sales pitch — "this could be your site"), the actual bar for this build is a genuine "wow" reaction from someone seeing it cold, not just an acceptable/competent result. Hold this as the target through every stage from here on — B1's design system, B2's visual design/code, C1's content, C2's media — not just as a final check bolted on at the end. D) Refinement's step 0 sweep and the final sequence exist partly to catch anything that would undercut that reaction before the pitch happens.

As soon as these are confirmed, write them into `CONTEXT.md` under `## Project` (see Context Persistence above).

#### Niche Context

The sitemap is not a separate upfront gate — it emerges from the Content JSON in C1, after styling is locked. This part of A) Project Context just collects the strategic context that JSON generation will need later, so it doesn't have to be gathered mid-build.

Ask one at a time, only what's missing:

- business type
- location or service area
- main offer
- target audience
- website goal
- main conversion action
- services or products
- important trust factors
- competitors or inspiration websites (also feeds B2's Pinterest/reference step)
- extra notes

If the user already gave any of this earlier in A) Project Context, reuse it — don't re-ask. If the user says `skip`, make the strongest expert assumption and note it as an assumption when C1 uses it.

**Push back on weak or vague answers instead of accepting them at face value.** A bad assumption locked in here (a fuzzy conversion goal, an undifferentiated "everyone" target audience, a website goal that doesn't actually match the business model) is expensive to unwind once B/C have built on top of it. If an answer is vague, generic, or internally inconsistent with something said earlier in A) Project Context, ask one direct follow-up that names the specific gap or contradiction rather than silently accepting it or making an assumption on the user's behalf — e.g. "you said the main conversion action is bookings, but the website goal you gave sounds like brand awareness — which one should the homepage actually optimize for?" This applies only to genuinely load-bearing gaps (things C1's structure/content decisions depend on), not to stylistic nitpicking — don't turn context-gathering into an interrogation over minor details.

No approval gate here; this is context-gathering only, part of A) Project Context. Move to B) Design once you have enough to work with.

### B) Design

Purely design — colors, fonts, visual/motion code. No content, no sitemap, no copy. Once locked, done forever for the rest of the build. Run these sub-steps in order:

1. Design system (colors/fonts + `impeccable init`) — hard gate
2. Visual design & code (styling only; route chosen via `AskUserQuestion` each time — see B2) — hard gate(s), one or two depending on route

Write each approved result to `CONTEXT.md` as soon as it's approved (see Context Persistence above) — do not wait until the end of stage B.

### C) Customize

Content and media — built on top of the locked B design system, no visual design decisions happen here. Run these sub-steps in order:

1. Content Intake + Content JSON + Website Copy (ask for the user's available content first, then the user runs `website-pass` manually and pastes back the structure/content/copy JSON; hard gate — this is where the sitemap and final copy are both decided)
2. Media — hard gate

### D) Refinement

Run the skipped/deferred sweep, then baseline automated checks (lint/build, confirm the site loads), then hand the user a fixed, ordered sequence of refinement skills to run (situational taste pass → `impeccable critique` → `design-taste-frontend` → `impeccable audit` → `distill`/`clarify`/`adapt` batch → `polish`/`optimize`/`harden` batch → `cleanse-repo` → `document`/`extract` batch → `update-context`), pushing to GitHub after every step. Once the user confirms the full sequence is done, proceed to Cloudflare Deployment Setup (see that section below) — deployment is the standard conclusion of Refinement, not a separate request the user needs to make. See the full D) Refinement Sub-Step section below for the exact flow and step-by-step detail.

## Project Folder Behavior

Before creating files, confirm where the project should live.

Default behavior:

- If the current folder is already the intended project folder, use it.
- If the current folder is a broad parent workspace holding multiple projects, create a new child folder for this business/product/landing page.
- Use a clean slug folder name based on the business/product name unless the user gives an exact folder name.
- Never create setup files directly in a broad parent workspace unless the user explicitly confirms that location.
- Never delete unrelated files.

Ask:

`Should I create a new folder for this project, or use the current folder?`

If the user wants a new folder and no folder name is provided, use:

`<business-name-slug>-website`

## Intake

Ask one question at a time.

Start:

`What kind of project is this — a client's business site, your own agency site or landing page, a funnel, a SaaS landing page, or something else? And what's the business/product name?`

Then ask only what is missing for the current stage:

- business/product niche
- location/service area (if applicable)
- current website or Google profile (if one exists)
- homepage sitemap
- colors
- fonts
- imagery/source assets
- real logo and official brand assets
- GitHub repo name preference

Record answers into `CONTEXT.md` as they come in, not only at the end of intake.

## B1) Design System Sub-Step

The user always has brand colors and fonts locked before this stage starts — this sub-step confirms and records them, it does not invent them from scratch.

1. Ask: `Confirm your brand colors and fonts (or point me at where they're already defined).`
2. Identify the role of each color (background/base, primary CTA/accent, text/authority/neutral). If contrast or balance is missing, recommend only the minimum extra color needed and get approval for the addition.
3. Confirm heading/body/fallback fonts. Never use Inter unless the user explicitly asks for it.
4. Run `impeccable init` (once per project) to write `PRODUCT.md` and `DESIGN.md` from the confirmed colors/fonts plus a codebase crawl. This is the project's design-system record — do not recreate a separate palette/font doc elsewhere.
5. If `DESIGN.md` doesn't cover something your own process needs (spacing scale, shadow rules, motion rules, component shape language), optionally enrich it with `impeccable`'s craft/shape reference material (`brand.md`, `layout.md`, `typeset.md`, `colorize.md`) merged into the same `DESIGN.md` — this is a gap-filler, not a competing system. The confirmed colors/fonts from steps 1-3 stay the source of truth; enrichment only adds what's missing.
6. Ask for approval before locking: `Do you approve this design system, or do you want changes?`

**Once locked, `DESIGN.md` (plus the approved colors/fonts and any real assets in the project folder) is the only source of design truth for the rest of this build.** Do not fall back on any coding agent's own built-in design defaults, generic taste heuristics, or built-in site/design-generation skill (e.g. Codex's built-in `site` skill, or an equivalent default in any other coding agent) for design decisions — those produce a generic result disconnected from the locked system and are exactly the failure mode this stage exists to prevent. If a coding agent has its own built-in design/site-building skill, explicitly instruct it not to use that skill for design in this project's `AGENTS.md`, so the instruction persists across every new session/thread rather than needing to be repeated. Built-in skills remain fine for genuinely separate mechanical tasks (e.g. a deployment/publish skill) — this restriction is about design decisions specifically, not every built-in capability.

**Gotchas (recurring issues from real runs — check these every time):**

- **Font inconsistency between nav, buttons, and body text.** This has happened repeatedly across projects: numbers/stats, CTA buttons, and nav links end up rendering in a different font than the confirmed body/heading fonts (often a browser default slipping through on a specific element type rather than an actual design choice). Before locking the design system, and again during Refinement, explicitly check that every distinct text role (headings, body, nav links, buttons, numbers/stats) is actually using one of the confirmed fonts — don't assume a global font-family rule caught every element type.
- **Logo doesn't sync with the header background.** This has happened repeatedly: a supplied logo file (often a white-background PNG) clashes visually with the header color once placed, and it isn't caught until a client-facing review. When the real logo is supplied, check it against the actual locked header background color before considering B1 done — if it's a raster file with a mismatched background or poor contrast, ask whether to get a transparent/SVG version or redraw it as part of this gate, not as a later fix.

Do not proceed to B2 until approved.

## B2) Visual Design & Code Sub-Step

After the design system is locked:

**Strict color/font discipline while coding (do this once, correctly, so no separate later color-drift verification pass is needed):** every color and font that lands in actual code during this stage and beyond must be the literal locked value from `DESIGN.md` — a hex/token straight from the file, not an approximated or "close enough" shade chosen from memory or instinct. Before writing any component that uses color or type, pull the exact value from `DESIGN.md` rather than recalling it. This is what makes B1's "DESIGN.md is the only source of design truth" rule actually hold under real coding pressure, not just in principle — drift happens one small unverified color choice at a time, not in one obvious violation, so the discipline has to be at the point of writing each value, not caught after the fact.

**Never build from scratch with no visual source.** Every route below starts from something real — a found reference, a cloned page, a generated design image, or a live site to recreate. A model building a hero with zero visual grounding produces generic, tasteless output; this stage exists specifically to prevent that. Do not skip straight to coding without picking one of the routes below first.

**Scope is whatever was actually produced this round — not always just the hero.** Some routes (cloning a whole page via another coding agent, `feel-creation` on a full reference site) naturally produce several sections or a complete page in one pass; others (a single inspiration image) naturally produce just a hero. Every approval question below should reference the actual scope built, not assume it's always "the hero."

**Build every section as its own component from the start** (per Strict Defaults' per-section component rule) — don't code inline into a page file and split it out later. This applies to every route below, regardless of scope.

### Choosing a route (always ask — never silently default)

Before doing any coding work, use `AskUserQuestion` to ask which route to use this round. Do not pick one automatically, and do not build from scratch if the user doesn't answer — wait for a route to be chosen. Offer these four:

1. **feel-creation (clone/recreate a live site)** — a live URL or screen recording exists; reverse-engineer its structure/motion, then reskin into `DESIGN.md` and swap content. Best when preserving a specific interaction system matters.
2. **Clone via another coding agent, paste code here** — the user runs a different coding agent themselves (to save this session's usage) to clone a whole page or set of sections, then pastes the resulting code back into this chat for restyling.
3. **impeccable shape → craft (AI-generated design)** — `impeccable shape` first visualizes a brand toolkit (button style, icon style, component look) grounded in `DESIGN.md`; once approved, `impeccable craft` builds from it, optionally fed a real inspiration example for extra grounding.
4. **Found inspiration image, build on top of it** — an existing inspiration image (Pinterest, Dribbble, Behance, competitor site, screenshot) as the direct source to code from.

If the user wants design variety before committing to any of the four, prepare the `$design-variant-images` handoff first and tell them to run it manually in a new chat — do not run it automatically from this workflow. See "Design variant handoff" below for the exact prompt shape. Once a direction is chosen (or the user skips straight to a route), proceed to the chosen route below.

### Route 1: feel-creation (clone/recreate a live site)

Use this route when the user supplies an inspiration URL, a screen recording, or asks to preserve a reference's structure, rhythm, motion, or interaction system while rebranding it.

Run `$feel-creation` for the analysis and implementation. Do not rebuild its detailed reverse-engineering workflow inside this setup skill. This stage owns the project gate and design-system context; `$feel-creation` owns source inspection, experience mapping, motion architecture, implementation fidelity, originality safeguards, responsive behavior, and browser QA.

1. **Invoke the specialist:** use `$feel-creation` directly in the current chat when available. Give it the live URL and/or recording path, project root, locked `DESIGN.md`, truthful brand/content context, target route, and the actual scope requested (hero-only, several sections, or a complete page). If the skill cannot be invoked in the current environment, output a filled copy/paste handoff prompt rather than paraphrasing its instructions.
2. **Choose the fastest source:**
   - If a live URL exists, inspect the live site first with Browser/Chrome/Playwright. Use the recording only to cross-check states that are hard to trigger live.
   - If only a recording exists, inspect metadata and extract a representative storyboard/keyframes with native media tools first. Use Computer Use playback only when direct decoding or frame extraction is unavailable.
   - If video-only playback is becoming slow and a live URL may exist, ask for the URL before spending time on frame-by-frame UI playback.
3. **Map the whole experience before coding:** require `docs/FEEL-MAP.md` or an equivalent confirmed map covering structure, section order, layout logic, visual rhythm, on-load sequence, scroll behavior, pinned/sticky ranges, reveal/parallax/scale/fade/transform effects, interaction patterns, transition style, layering/z-index system, and responsive collapse behavior.
4. **Use a bounded evidence pass:** inspect one broad full-page structure view plus 3-6 representative interaction/scroll checkpoints. Add more only when a distinct behavior is still unresolved. Do not repeatedly capture nearly identical frames.
5. **Write the confirmed system into project context:** link `docs/FEEL-MAP.md` from `CONTEXT.md` and add the source URL/video path plus a short experience summary under `## Hero Design`. Treat the reference section order as a structural starting point, not an approved sitemap; C1 still decides the final section semantics and content.
6. **Apply feel-copy, not brand-copy:** preserve the reference's composition, motion choreography, timing logic, interaction model, and cinematic rhythm. Replace its name, copy, product/service messaging, palette, typography, imagery/video, icons, and brand graphics with the locked `DESIGN.md` system and truthful project assets. Do not reuse proprietary copy or assets from the reference.
7. **Code the approved scope:** build whatever scope was requested — hero + first transition, several sections, or a complete page. Use Framer Motion for normal choreography and GSAP/ScrollTrigger for verified pinned, scrubbed, or sequenced behavior. Include reduced-motion and mobile fallbacks.

Fallback handoff prompt:

```text
Use $feel-creation.

Project root:
Reference live URL:
Reference recording/screenshots:
Locked design system: DESIGN.md
Project context: CONTEXT.md
Target route:
Scope: hero + first transition / several sections / complete landing page
New brand/product/service:
Truthful content constraints:
Real media/assets:
Required desktop/tablet/mobile support:

Analyze the source once, create docs/FEEL-MAP.md, preserve its experience system, replace its identity, implement the requested scope, and verify the result in a real browser.
```

**Gate:** present the coded result at the requested scope and ask: `Do you approve this coded design (styling only), or do you want changes?` Do not analyze the same source again unless the user identifies a missed behavior.

### Route 2: Clone via another coding agent, paste code here

Use this route when the user has already cloned a page or set of sections themselves using a different coding agent (to conserve this session's usage) and is pasting the resulting code back.

1. **Read the pasted code as-is first.** Don't restyle immediately — understand its actual structure (sections, components, layout logic) before touching anything.
2. **Gate 1 — structure approval:** present a short summary of what was pasted (section list, overall layout approach) and ask: `Does this structure look right to build on, or should we adjust before restyling?` Do not proceed to restyling until the user confirms the structure is worth keeping.
3. Once the structure is approved, restyle and customize it into the locked `DESIGN.md` system — swap colors/fonts/spacing/motion to the approved values, split into per-section components per Strict Defaults, remove any branding/assets/copy that belongs to wherever the code was cloned from.
4. **Gate 2 — final result approval:** present the restyled result and ask: `Do you approve this restyled design (styling only), or do you want changes?`

### Route 3: impeccable shape → craft (AI-generated design)

Use this route when there's no live reference to clone and no strong found inspiration image, but the user wants an AI-generated design grounded in the locked system.

1. Run `impeccable shape` to visualize a brand toolkit — button style, icon style, component look and feel — grounded in `DESIGN.md`. If the user has a real inspiration example to feed it for extra grounding, include that.
2. **Gate 1 — shape approval:** present the brand-toolkit visualization and ask: `Do you approve this brand toolkit direction (buttons, icons, component style), or do you want changes?` Do not proceed to `craft` until this is approved.
3. Once approved, run `impeccable craft` (the standard new-work command — see "Keep model behavior in mind" below) to build the actual scope from the approved shape direction.
4. **Gate 2 — craft result approval:** present the built result and ask: `Do you approve this coded design (styling only), or do you want changes?`

### Route 4: Found inspiration image, build on top of it

Use this route when a specific inspiration image (Pinterest, Dribbble, Behance, competitor site, screenshot) already fits and there's no need for a live-site clone or AI-generated design.

1. Confirm the inspiration image with the user if not already supplied.
2. Regenerate it through the locked `DESIGN.md` system rather than copying its palette, typography, branding, or assets.
3. Code the approved scope with `$reference-clone` (measure the image, build per section, diff against the reference until it matches, optional Gemini/Codex rival build via council). It replaces Stitch. Use Stitch or image-to-code only if reference-clone cannot run.
4. **Verify in a real browser before presenting for approval:** load it in a real browser, confirm no console errors, check it against `DESIGN.md`'s literal color/font values (not just "looks close"), and check desktop/tablet/mobile at real breakpoints, not just desktop.
5. Compare the coded result to the approved source image and correct obvious mismatches (composition, spacing, hierarchy) before presenting for approval.

**Gate:** present the coded result and ask: `Do you approve this coded design (styling only), or do you want changes?`

### After any route's gate(s) are approved

Ask: `Should I extend this system across the remaining homepage sections now?` if the approved scope didn't already cover the full homepage. After approval to continue, extend the same visual/motion system across the remaining structure in one coherent pass. This is still a styling shell: do not treat any route's source copy or section semantics as final content, and do not bypass the C1 Content JSON gate.

### Design variant handoff

Output the `$design-variant-images` handoff as a copy/paste prompt in this shape:

```text
Use $design-variant-images.

Business:
Niche:
Location/service area:
Website goal:
Target section:
Approved colors:
Approved fonts:
Sitemap context:
Must-have elements:
Do-not-invent rules:
Inspiration image path(s):
Output folder:
Extra idea/direction:
```

Fill every field from the approved project context. If any field is unknown, write `Unknown / ask user` instead of inventing it. Do not proceed into image generation inside `setup-website-project` unless the user explicitly asks this same chat to run the variant skill.

Also output a machine-readable JSON object for the same design-image request so the user can reuse it in image/design tooling. The JSON must include: `business`, `niche`, `location_service_area`, `website_goal`, `target_section`, `approved_colors`, `approved_fonts`, `sitemap_context`, `must_have_elements`, `do_not_invent_rules`, `inspiration_image_paths`, `real_asset_paths`, `output_folder`, `extra_direction`, `negative_direction`.

**File format:** never write this JSON object to a standalone `.json` file. Save it to a `.md` file (e.g. `docs/<section>-image-prompt.md`) with the JSON inside a fenced ```json code block, plus a short heading and a `## Changelog` section at the bottom noting what changed between prompt revisions. This keeps the prompt human-readable/diffable in the repo and consistent with how other project docs are stored. When a prompt is revised after user feedback (e.g. after seeing a generated image and requesting fixes), overwrite the same `.md` file in place, bump the changelog rather than creating a new versioned filename, unless the user asks to keep both.

Button and proof guidance for any design/image direction produced in B2:

- Do not default to perfectly sharp-edged buttons. Use brand-appropriate buttons with a subtle radius unless the user explicitly asks for fully square buttons.
- If a business has multiple branches, do not present one city/location as the only trust proof unless the user confirms the page is branch-specific.
- For Google/social proof, prefer truthful broad phrasing like `Hundreds of 5-star reviews` with a Google icon when exact rating or review count should not be shown. Do not show exact review counts, exact ratings, or branch location proof unless explicitly approved.
- Prefer real logo and real business photos when the user says they will provide them. Ask for those assets before final image-generation handoff if they are material to the design.

Design fidelity rule:

- Text prompts are the lowest-fidelity source.
- Detailed prompts are better but can still produce generic design.
- Images communicate design direction better than text.
- Code or real design output communicates structure more precisely than images.
- Prefer the highest-fidelity source the user can provide without slowing the project unnecessarily.

### Efficiency rules

- Prefer a live URL over slow video playback whenever both show the same experience (Route 1).
- Analyze once, save the map to `CONTEXT.md`, and implement from that record.
- Do not scaffold the application, install dependencies, or build code until the source/reference is complete enough to avoid rework.
- Do not run multiple routes for the same design. Pick the strongest route for the current situation, then verify it — the four routes above are alternatives, not steps that all need to run.
- Verify only the approved scope in proportion to this gate. Full-site QA belongs after the remaining sections and content are merged.

Keep model behavior in mind:

- With GPT/Codex-style models, `image-to-code` has been the most reliable default for coding from an approved visual because it forces image analysis before implementation.
- With Claude Sonnet-style models, manual prompting directly from the approved visual, informed by the locked `DESIGN.md`, tends to produce strong results for the same visual.
- `impeccable craft` (Route 3) is an alias for `impeccable`'s standard new-work flow under the hood — same underlying behavior as running `impeccable` with no command, just a more familiar name for this workflow.
- Do not treat one method as universally best; use isolated tests when quality matters.
- Whichever method is used, B1's strict literal-value discipline (pull colors/fonts straight from `DESIGN.md`, never approximate from memory) applies regardless of coding method.

## C1) Content Intake + Content JSON + Website Copy Sub-Step (hard gate)

This is the step that decides the site's actual structure, content, and final copy — it happens after styling is locked, not before. It fully replaces what used to be two separate steps (a structure-only Content JSON gate, then a later copy-polish handoff): `website-pass` produces implementation-ready structure and final prose together in one pass.

**`website-pass` is always run manually by the user in their own message/session — this workflow must never invoke it automatically.** This skill's job in C1 is to (a) prompt the user for their content, (b) record it into `CONTEXT.md`, (c) tell the user to run `website-pass` themselves and paste back the resulting JSON, and (d) pick up from step 4 below once they hand it back. Do not call the `website-pass` skill, do not simulate its output, and do not generate an equivalent JSON yourself as a substitute — wait for the user's actual output.

1. First ask the user for the raw content/business information they have for the homepage. Use this exact prompt unless the current project context already makes a narrower question better:

   `Send me all the content info you have for this homepage — services/products, offers, audience, benefits, proof/trust points, locations, contact/CTA details, FAQs, must-include wording, and anything I must not invent. Paste it messy if needed.`

   Wait for the answer. Do not generate or ask approval for the Content JSON before the user has had a chance to provide their content input, unless they explicitly says `skip` or confirms the saved `CONTEXT.md` already contains everything.
2. Record the user's raw input into `CONTEXT.md` under `## Content Intake` (summarized cleanly, preserving exact must-use wording, numbers, names, URLs, and do-not-invent constraints). If critical facts are missing, ask one focused follow-up question at a time. If the user says `skip`, make the strongest expert assumption and label it as an assumption for `website-pass` to use.
3. Tell the user to run `website-pass` themselves (a separate manual invocation, e.g. `$website-pass` in their own message) with the approved project context (niche, audience, goal, conversion action, trust factors, tone) plus the C1 content intake just recorded, and to paste the resulting JSON back here. If the project already has an existing homepage layout worth preserving (e.g. a working menu widget, a specific section behavior the user likes), remind them that `website-pass` can be pointed at the current layout/components as inspiration to adapt around rather than replace outright — see `website-pass`'s own "Existing Layout Adaptation" behavior. Do not proceed to step 4 until the user has actually pasted the JSON back.
4. **This is a high-risk human validation zone — treat it with more weight than a routine approval ask.** The content going out here carries the client's real name, real claims, and real contact details; a wrong or invented fact here isn't a cosmetic bug, it ships as something the business is now publicly saying. Once the user pastes the JSON, present it (or a readable summary of its section list plus key copy when it's large), explicitly flag anything in `website-pass`'s own `missing_information` list or any placeholder/assumption markers so the user's eyes go straight to what still needs real confirmation, and ask: `Do you approve this content and structure, or do you want changes?` This single gate covers the section list (sitemap), the section content, and the final copy — there is no separate sitemap gate and no separate copy-polish gate afterward.
5. Once approved, merge it into the actual homepage: keep the B2 styling, motion feel, and approved `DESIGN.md` branding exactly as-is, and replace placeholder/reference content with the approved JSON. Build all approved sections in one coherent pass instead of editing section-by-section. The implementation may adapt layout components to fit the existing look and feel, but it must not change approved content claims or introduce new unverified claims.
6. Save the approved JSON into the project (e.g. `docs/CONTENT.json` referenced from `CONTEXT.md`) so it's available for rebuilds and future reference.

Do not proceed to C) Customize until this is approved. Record the final approved section list into `CONTEXT.md` under `## Sitemap` once the JSON is locked, so later stages still have a single place to read the site structure from.

### Design System Record

`DESIGN.md`, written by `impeccable init` in B1 (and optionally enriched with `impeccable` reference material), is the project's single design-system record — palette rules, typography, spacing, layout principles, motion, button styles, nav/header style, card/panel style, mobile adaptation. Do not create a second, competing design-direction file. The rest of the homepage is built from `DESIGN.md` plus the approved hero (B2) so all sections feel connected.

## C2) Media Sub-Step

Website copy is no longer a separate C-stage sub-step — it's produced together with structure in C1 via the user's manual `website-pass` run. C now starts directly at Media.

Before assuming no media exist or reaching for generated/stock imagery or video, stop and ask:

`What media sources are available — real business photos/videos, logo/brand assets, fleet/product/service photos or footage, Google profile images, stock/reference images or video, or should I use generated media?`

Wait for the answer. Do not take "no media provided yet" for granted and continue on your own — ask explicitly every time this gate is reached.

Rules:

- Ask specifically for the real logo and official brand marks if they have not already been supplied. A generic text treatment, guessed mark, or AI-generated imitation is not a final logo.
- Prefer real business photos/video when available.
- Do not imply exact inventory, vehicles, products, team, awards, or facilities unless verified.
- If using generated or stock media, label it as placeholder/reference in project docs.
- Optimize images and video before production use.

After the media source and direction are set, show the plan and stop and ask:

`Do you approve this media direction, or do you want changes?`

Do not proceed to Refinement until this is approved.

## D) Refinement Sub-Step

Refinement is a two-part handoff: this skill does baseline automated checks, then the user manually runs a fixed, ordered sequence of `impeccable` (and related) skills and fixes what each one finds. **Never invoke these skills for the user** — same rule as every other handoff in this workflow — prepare the sequence and tell the user exactly what to run, in order, then wait.

0. **Skipped/deferred sweep (mandatory, before anything else in this stage).** Before starting the baseline checks, review the whole build so far for anything that was skipped with `skip`, deferred, marked as a placeholder/assumption, or left as a `missing_information` entry (from C1's content JSON, C2's media gate, or any other stage) — and resolve or explicitly re-confirm each one now, not silently carry it into a "live" site. Concretely:
   - Re-read `CONTEXT.md` end to end for any assumption made on the user's behalf when they said `skip`, and any section still marked placeholder/pending.
   - Check `website-pass`'s `missing_information` list from the approved Content JSON (C1) and confirm each entry is either now resolved or explicitly still acceptable to ship with a placeholder.
   - Check whether C2 Media's approved direction actually got fully applied, or whether some slots are still on placeholder/generated media the user hadn't seen yet.
   - Present this sweep to the user as a short list — resolved / still pending / user must decide — before touching the baseline checks below. Do not proceed to step 1 until this sweep is done, even if nothing turns up (say so explicitly rather than skipping the sweep itself).
   - This is a hard gate specifically because deferred items are easy to genuinely forget by the time a build reaches Refinement — this step exists to make forgetting them structurally impossible rather than relying on memory.
1. **Baseline automated checks** (done by this skill, not the user) — build/runtime sanity only, not a design or responsiveness pass (responsive sizing is handled later in the ordered sequence below — don't duplicate it shallowly here):
   - Run lint/build checks when scripts exist; fix anything that breaks the build.
   - Load the site in a browser and confirm it renders without console errors.
   - Fix anything broken found here — this is a sanity pass, not a craft/taste pass.
   - State an explicit verdict before moving to step 2: `VERDICT: PASS` (build succeeds, no console errors) or `VERDICT: NEEDS-FIXES — <specific list>`. Do not hand the ordered sequence below to the user on a `NEEDS-FIXES` verdict — resolve the baseline first, since craft critique on a broken build wastes that pass.
2. **Hand the user the fixed refinement sequence**, in this exact order, using this exact continuation loop for every numbered step below:
   - Give the user the exact prompt/command for the current step.
   - Wait for the user to say the step is done.
   - Run `$push-everything` (stage, commit, push) immediately — never skip this, never batch multiple steps into one push, so progress is never lost mid-sequence.
   - Give the user the exact prompt/command for the next step and repeat, until all 10 steps are complete.

   Point every step at `CONTEXT.md` / `DESIGN.md` so each has the approved design language and content-truthfulness rules.

   **Every step's prompt must explicitly state the scope is the whole page, all components — not just recent or uncommitted changes.** Commands like `impeccable critique`/`audit`/`adapt`/etc. accept a `[target]` argument and can otherwise default to scoping narrowly (whatever's currently open, whatever changed most recently, an uncommitted diff). That is the wrong scope for Refinement — the whole homepage, every component, needs to go through every step in this sequence, not just whatever was touched last. State this explicitly in each step's handed-off prompt (e.g. "run this across the entire homepage and every component, not just recently changed files") rather than assuming the default scope is correct.

   **Run all 10 steps, in order, without skipping or silently omitting any of them.** Even a step that seems like it won't find anything (e.g. the situational taste pass, if nothing obviously needs it) still gets explicitly confirmed as "nothing needed here" rather than quietly skipped — the user should see all 10 steps accounted for, not a shortened list.

   1. **Free-form taste refinement (situational — only what actually feels needed).** Run whichever of `impeccable typeset`, `layout`, `colorize`, `animate`, `delight`, `bolder`, `quieter`, `overdrive` genuinely improve this specific site — not a fixed checklist, not all of them by default. This happens *before* critique so critique evaluates the already-refined result, not the raw B2/C1 output. `colorize` must stay inside the locked `DESIGN.md` palette (see B1's design-truth rule) — it's for applying color strategically within the approved system, not introducing new colors.
   2. **`impeccable critique`** — always run, no exceptions. It scores the page and names specific findings/recommended follow-up skills. Fix what it finds before moving on.
   3. **`design-taste-frontend`** — run after critique. In practice this adds a further layer of polish on top of what critique alone produces.
   4. **`impeccable audit`** — technical checks (a11y, perf, responsive baseline, structural issues). Fix what it finds.
   5. **`impeccable distill` + `clarify` + `adapt`, run together as one batch.** Applied to the whole page by default — only scope one of these three down to a specific section if the user explicitly asks for that. `adapt` is where responsive/viewport sizing (desktop/mobile layouts, text-wrapping) actually gets handled; `clarify` is UX copy only (labels, errors, empty/success states) and doesn't touch layout, so it has no real overlap with the other two. `distill` and `adapt` both touch layout/CSS (distill simplifies structure, adapt adjusts it per breakpoint) — if the two produce conflicting layout changes in the same batch, resolve by re-checking the result against `DESIGN.md` rather than assuming the batch self-reconciled.
   6. **`impeccable polish` + `optimize` + `harden`, run together as one batch.** This is the final quality/performance/production-readiness gate — `optimize` is also where the animation-performance check belongs if GSAP/Framer Motion effects were added in B2 and the site feels sluggish to navigate, not just visually correct.
   7. **`cleanse-repo`** — clean the whole repository (build artifacts, unused assets, stray files) now that the real, final code exists to check against.
   8. **`impeccable document` + `extract`, run together.** Regenerates/updates `DESIGN.md` and pulls reusable tokens/components from the now-final real code — this is the design system's real, current state after all the refinement above, not the pre-refinement snapshot from B1.
   9. **`update-context`** (see below for why this still runs, not just the run-log).
   10. **Deploy** — proceed to Cloudflare Deployment Setup below.

   **Component-level polish (situational, fits inside step 4-6 territory).** If one specific individual element still feels generic after critique/audit (a background/shader effect, a nav interaction, a specific card treatment), the fix is a targeted component swap — point the user at a component library (e.g. 21st.dev, Godly, Fancy Components, or the project's own `shadcn` registry via `mcp__shadcn__*`) for that one element, adapt the result into `DESIGN.md`, and leave everything else untouched. This is a scoped swap, not a redesign — same discipline as the scope-creep gotcha below.

3. **Wait for the user.** Do not proceed to Cloudflare deployment until the user explicitly says they're done with the whole sequence above (e.g. "done", "that's it", "ready to deploy"). This is a hard gate like the others — do not let the user skip ahead mid-sequence without saying so explicitly.
3.5. **"Wow factor" check (for speculative build-then-pitch projects — see A) Project Context).** Before moving to deployment, give an honest, specific answer to: would a business owner who has never seen this before, looking at it for the first time, be genuinely impressed — not just find it acceptable or competent? This is not a rhetorical question to nod past. If the honest answer is "acceptable but not stunning," name the specific thing holding it back (a section that still feels generic, imagery that doesn't sell the business, a hero that doesn't land) and flag it to the user before deployment rather than shipping something merely fine. Skip this check entirely for non-pitch projects (client-requested builds, the user's own agency site, funnels) where "wow" isn't the actual goal.
4. Once the user confirms the full sequence is done:
   - Run `update-context` (step 9 above) if not already run as part of the sequence.
   - Proceed to the Cloudflare Deployment Setup below automatically — do not wait for the user to ask for "Cloudflare" by name. Deployment is the standard conclusion once the user confirms Refinement is done.

**Why `update-context` still runs even though the run-log (Trick 13) already tracks stage history:** the run-log is a low-level, machine-readable event trail (`.setup-website-project/run-log.jsonl`) — it's not a substitute for `CONTEXT.md`'s human-readable current-state summary. `update-context` should treat the run-log as one of its source-of-truth inputs (alongside code/git state) when synthesizing `CONTEXT.md`'s `## Status` section, rather than duplicating what the log already tracks. The goal stated for this: no matter which session, coding agent, or tool picks up this project next, `CONTEXT.md` should immediately show which stage the build is actually at — that's `update-context`'s job, the run-log is just one of the facts it now has available to draw from.

**Gotchas (recurring issues from real runs — check these every time):**

- **Scope creep on narrow fix requests.** This has happened repeatedly: a request to fix one specific, narrowly-scoped element (e.g. "change the truck icon") ends up also touching unrelated elements nearby (e.g. the directions tab) that weren't part of the ask. When a fix request names a specific element, touch only that element — if a broader change genuinely seems warranted, name it back to the user as a separate suggestion rather than making it unasked.
- **Sticky/fixed header or modal z-index bugs.** This has happened repeatedly across projects: a sticky header or modal ends up stacking on top of scrollable content it shouldn't cover, usually only becoming visible once real content length/scroll behavior is tested rather than in a static screenshot. Let `impeccable adapt`/`audit` catch this as part of their own normal responsive checks rather than assigning it to a specific command by name — just make sure whoever is checking the site scrolls real content length, not just the top-of-page state, at some point in the refinement sequence.

## Strict Defaults

Frontend Stack:

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Next.js file-based routing
- **Every homepage section (Hero, Services, Testimonials, CTA, FAQ, etc.) as its own separate component file** — never inline multiple sections into one large page file. This is a portability requirement, not just code organization: a section built this way can be copied wholesale into a different client project when its layout/mechanic is reusable, without having to extract it from a monolithic page first. Each section component should be reasonably self-contained (its own props/data shape, not reaching deep into page-level state it doesn't need) so a copy-paste actually works cleanly.
- **A single, explicit assets folder for all media** (default `public/assets/`, or the project's own established convention — detect it rather than assuming) that holds both AI-generated media (from `media-gen`'s handoffs) and anything the user manually adds. Create this folder early (A/B, not deferred to C2) and link it explicitly in `AGENTS.md` so any coding agent picking up the project later knows exactly where media belongs, rather than scattering assets across `public/images/`, `public/media/`, and ad hoc locations inconsistently across the same project.

UI / Component Stack:

- shadcn/ui
- Radix UI
- Phosphor icons (`@phosphor-icons/react`) — minimal, consistent icon set used across every landing page and app build. Note this explicitly in `AGENTS.md` so every new session/thread reaches for Phosphor by default rather than falling back to whatever icon set a coding agent defaults to. shadcn/ui's generated component code sometimes ships with Lucide icon imports baked in by default — swap those to the Phosphor equivalent rather than leaving a mixed icon set in the same project.

Motion / Animation Stack:

- Framer Motion for normal premium animation
- GSAP + ScrollTrigger for stronger scroll effects only when justified
- Lenis for smooth scrolling when it improves the experience

Hosting / Deployment:

- Cloudflare Workers
- Use OpenNext only when the chosen Next.js deployment path requires it.

Brand Assets / WhatsApp:

- Use the client's real logo everywhere a logo is shown. Ask for the official asset early; prefer SVG, then a high-resolution transparent PNG. Never fabricate a replacement without explicit approval.
- Every client website with WhatsApp as a contact channel must include a prominent, polished WhatsApp widget that feels intentionally designed, not like a tiny generic floating icon.
- The widget must be bold, immediately recognizable, accessible, mobile-safe, and visually consistent across the site.
- Color the widget to the client's approved website brand palette. Do not default to WhatsApp green unless it is part of the approved palette or the user explicitly requests it.
- Preserve the recognizable WhatsApp glyph and strong contrast. Use the official icon asset or a faithful icon-library glyph; do not draw an inaccurate substitute.
- Include a clear accessible label such as `Chat on WhatsApp`, a generous tap target, visible hover/focus states, safe-area spacing on mobile, and no overlap with navigation, cookie banners, or important CTAs.
- Use the confirmed WhatsApp number and a truthful prefilled message. Never invent the number.

Existing Project Info:

- Inspect the current folder first.
- Use the current folder if it is the project folder.
- Do not delete unrelated files.
- Do not switch frameworks unless the user explicitly asks.

## Tool Mapping

- Codex and OpenCode use `AGENTS.md`.
- Claude Code uses `CLAUDE.md`.
- Windsurf uses `.windsurfrules`.
- Cursor uses `.cursor/rules/project.mdc`.
- Antigravity uses `.antigravity/rules.md` and workflow files.
- Google AI Studio is used manually by pasted instructions and does not need an automatic repo instruction file.

## Files To Create Or Update

- `AGENTS.md`
- `CLAUDE.md`
- `.windsurfrules`
- `.cursor/rules/project.mdc`
- `.antigravity/rules.md`
- `.antigravity/workflows/build-website.md`
- `.antigravity/workflows/qa-check.md`
- `docs/WEBSITE-BUILD-SPEC.md`
- `docs/AGENT-WORKFLOW.md`
- `docs/STACK-RULES.md`
- `DESIGN.md` (written by `impeccable init`, project root — see B1)
- `docs/CONTENT-RULES.md`
- `docs/COMPONENT-RULES.md`
- `docs/PERFORMANCE-RULES.md`
- `docs/QA-CHECKLIST.md`

`AGENTS.md` is the master source of truth.

Adapter files must stay short — they only point to `AGENTS.md` and `docs/`, never duplicate its content. Once `AGENTS.md` itself has real content (business summary, sitemap, etc. — written by the model, not scripted), scaffold the four adapter stubs mechanically:

```bash
node <skill-base-dir>/scripts/scaffold-adapter-files.mjs --root <project-root> --project-name "<business name>"
```

This writes `CLAUDE.md`, `.windsurfrules`, `.cursor/rules/project.mdc`, and `.antigravity/rules.md` as short pointer stubs, skipping any that already exist rather than overwriting. It refuses to run if `AGENTS.md` doesn't exist yet — write that first. `.antigravity/workflows/build-website.md` and `.antigravity/workflows/qa-check.md` are real workflow content, not pointer stubs, so they're still written by hand, not by this script.

Do not duplicate massive instructions across every file.

## AGENTS.md Must Include

- a file-map table at the top linking every context file (WORKFLOW.md, CONTEXT.md, docs/onboarding.md, PRODUCT.md, SITEMAP.json, brand kit, DESIGN.md, content/*.json, docs/*) with one line on what each holds, and a note that adapter files point back here
- business summary
- project context (project type, business/product context, prospecting context when applicable)
- website goal
- target audience
- workflow stages:
  - A) Project Context
  - B) Design
  - C) Customize
  - D) Refinement
- approved sitemap
- approved colors and roles
- approved fonts
- design process
- design direction guide when created
- explicit instruction that `DESIGN.md` (plus approved colors/fonts/real assets) is the only source of design truth, and that any coding agent's own built-in design/site-building skill must not be used for design decisions on this project
- content, structure, and copy process (generated together via the user's manual `website-pass` run at C1)
- media process
- real-logo asset requirement and current logo status/path
- the project's explicit assets folder path, so any coding agent knows exactly where generated or manually-added media belongs
- branded WhatsApp widget rules, confirmed number, and prefilled-message requirement when WhatsApp is a conversion channel
- refinement/browser verification process
- frontend stack
- UI/component stack
- motion stack
- hosting/deployment target
- content truthfulness rules
- file safety rules
- do-not-delete-user-files rule
- final reporting expectations

## GitHub Repo

Create the repository immediately during A) Project Context once the project root and business name are known. Do not postpone repo creation until design, refinement, or deployment.

If no repo name was supplied, default immediately to the clean project-folder slug; do not block bootstrap on a naming question unless the user explicitly wants a custom name.

Repository setup must not race ahead of project-root confirmation: never initialize or create a repo in a broad parent workspace. Once the correct root is confirmed, and the minimum app scaffold/setup files exist to commit, run:

```bash
node <skill-base-dir>/scripts/bootstrap-github-repo.mjs --root <project-root> --slug <repo-slug> --private
```

Pass `--public` instead of the default `--private` only if the user explicitly asks for a public repo. This script mechanically handles: git init if needed, staging and an initial commit, `gh repo create` with `--source=. --remote=origin --push`, and reporting the repo URL. It aborts safely (without doing anything destructive) if `gh` isn't authenticated, if a remote already exists, or if the working tree is empty — read its output and resolve those cases before retrying rather than re-running blindly.

Do not force a commit if unrelated user changes need review — summarize first if the worktree contains unexpected files, before invoking the script.

**Checkpoint commits during active building.** The bootstrap commit above is a one-time setup step, not the only commit of the whole build. Make a local git commit at each meaningful, working milestone during B/C/D (e.g. after the design system locks, after the hero is coded and approved, after content is merged, after each significant Refinement fix) — these are cheap, local, reversible checkpoints that let the user roll back to a known-good state if a later change breaks something, per this workflow's "just do mechanical actions yourself" rule from A) Project Context. Give each commit a short, real description of what changed, and mention to the user that a checkpoint was made rather than committing silently. This is separate from pushing to GitHub — checkpoints can stay local until the next natural push point (end of a gate, or Refinement's final push).

## Cloudflare Deployment Setup

Trigger: run this automatically once Refinement is done and the latest work is pushed to GitHub, for every project that uses the Strict Defaults Next.js stack. Do not wait to be asked for "Cloudflare" or "deployment" by name — deployment is the standard next step after Refinement, not an optional extra.

Default deployment method: **Cloudflare Workers Git-integration** (connect the GitHub repo in the Cloudflare dashboard once; every future push auto-deploys). This is the standing default — do not ask the user to choose between Git-integration and a direct CLI `wrangler deploy` each time; only offer the direct-CLI path if the user explicitly asks for a one-off deploy without dashboard access. Only ever create `wrangler.jsonc` (never both `wrangler.jsonc` and `wrangler.toml` in the same project — having both risks the two configs drifting or conflicting; if a stray `wrangler.toml` exists from earlier scaffolding, remove it once `wrangler.jsonc` is confirmed working).

Skip only if:

- the project is not Next.js (a different stack was explicitly approved), or
- `wrangler.jsonc` and `open-next.config.ts` already exist and are wired up (already done, do not redo — the script also detects this and no-ops safely).

Steps:

1. Inspect `next.config.ts` for anything Cloudflare-incompatible (custom `next/image` loaders, Node-only APIs, edge-incompatible middleware) before running the script — this is a judgment check the script does not make.
2. Run:

   ```bash
   node <skill-base-dir>/scripts/setup-cloudflare.mjs --root <project-root> --slug <project-slug>
   ```

   This mechanically handles: guarding that the project is actually Next.js, skipping if already wired up, removing a stray `wrangler.toml` if present, installing `@opennextjs/cloudflare` and `wrangler` as dev dependencies, writing `open-next.config.ts` and `wrangler.jsonc` (with the real slug and today's date), adding the `cf:build`/`cf:preview`/`cf:deploy` scripts to `package.json`, ensuring `.open-next/` and `.wrangler/` are in `.gitignore`, and running a local build verification (`npx opennextjs-cloudflare build`). It exits non-zero with the real error on failure — fix the underlying issue (most commonly an incompatible API flagged in step 1, occasionally a safe-to-ignore Windows path warning) and re-run rather than proceeding past a failed verification.
3. Commit and push these config changes to GitHub (this is a config/tooling commit, distinct from content/design commits — do not bundle it with unrelated refinement work still under review).
4. Report to the user the exact settings to paste into the Cloudflare "Set up your application" / Workers Git-integration build screen (the script also prints these at the end):
   - Build command: `npm run build && npx opennextjs-cloudflare build`
   - Deploy command: `npx wrangler deploy`
5. **This is a high-risk human validation zone.** Going live is not reversible the way a local dev-server check is — once it's live it may already be in front of the client. Do not claim hosting is live or complete until the user explicitly confirms the Cloudflare dashboard shows a successful deploy, and do not treat a successful local build/preview as equivalent to a confirmed live deploy — they are different facts. Ask them to confirm once connected or deployed, and wait for that confirmation before reporting deployment as done anywhere (chat, `CONTEXT.md`, or the Final Output report).

If the user asks for direct deployment help beyond initial setup (env vars, custom domains, redeploys), inspect project package scripts and proceed with the appropriate Cloudflare Workers workflow from there.

## Final Output

Once Cloudflare deployment is confirmed live (the standard end of a build), before the final report, do two things in order:

1. **Analyze this project's own run-log for a data-driven skill-improvement recommendation.** Read `.setup-website-project/run-log.jsonl` for this project in full. Identify: which stage/gate had the most logged `--issue` entries (where errors concentrated), and — if timestamps make it inferable — which stage took the longest wall-clock time between its start and approval. Don't guess at this from memory; read the actual log entries. Present a short, concrete recommendation to the user: which specific skill or stage looks like the best candidate for further refinement based on this project's real data (e.g. "C1 had 3 logged issues this build, all around missing_information gaps — website-pass's intake question might need to ask for X more explicitly"), not a vague "consider improving things" statement. This is a recommendation for the user to act on, not something this skill edits automatically — the user reviews it and updates the relevant skill themselves (or asks this session to, as its own explicit request).
2. **Ask whether anything else went wrong or had to be corrected during this build that should be captured as a new Gotcha** — a mistake that's specific enough to recur on a future project, not a one-off. Use `AskUserQuestion`. If the user names something, write it into the relevant skill's Gotchas section immediately (same model-agnostic phrasing as existing entries — describe the failure and the check, never "Claude did X"), rather than waiting for a later `audit-run-logs` pass. This is the per-session counterpart to that periodic historical audit — catching it here, while it's fresh, is cheaper than rediscovering it across several future projects first.

Step 1 draws only on this one project's log (a quick, cheap, always-available signal); the standalone `audit-run-logs` skill remains the tool for a deeper sweep across many past projects' logs and transcripts when the user wants that.

Report:

- current stage completed
- files created/updated
- GitHub repo status/link
- Cloudflare hosting status
- next stage or next build step

Keep it concise.
