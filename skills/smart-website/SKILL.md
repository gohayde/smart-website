---
name: smart-website
description: One workflow that builds a premium, award-level local-business website in code, from a reference (image or link), from scratch with no reference, or from a saved template. Researches the business and competitors first, asks short button questions one at a time, builds with Impeccable as the design boss, then runs a scored fix loop with real measurements until the site is genuinely good, fast, ranks locally and converts. Website creation only: no contract, onboarding or upsell. Use this whenever the user says smart-website, build a website, build a site for a client, recreate this inspiration or reference, make a site from scratch, start from a template, or redo a site, even if they do not name the skill.
---

# /smart-website

Goal: a site that looks awards-level, loads fast, ranks in local search, says what the business does on the first screen, has a real call to action on every screen, and grows the client's revenue. Quality comes first; speed comes from AI doing the work, never from skipping a check.

Taste is the product. The loop trains it: **research, break down, build, score with evidence, fix, repeat.** Hadi judges looks only; the numbers and files are the agent's job.

Read `references/stack-and-state.md` before phase 0. It holds the stack, file chain, precedence, contact adapters, time budgets and tool checks that every phase relies on.

## Ground rules (and why)

- **Plain, short English.** Hadi may write in Malayalam and English. Always answer in simple English.
- **Hadi approves pictures only:** the hero options, the mock and the final look. Never ask him to approve files, JSON or code. Every gate is a hard stop: write `GATE: waiting for Hadi's yes`, wait, and record the exact version he approved. A yes for one version does not cover the next. Why: he cannot judge taste from files, and approvals tied to a version stop drift.
- **Impeccable is the design boss.** Never run two builder skills on the same page; they pull in different directions. Taste skill gives the fact-based brief and, if needed, its finish gate. Hallmark's theme library is not used.
- **One checker, once** (phase 8): Hallmark's `sloplint.mjs` if it runs on its own, else Taste's gate. Record the choice in `WORKFLOW.md`. Why: two checkers waste time and disagree.
- **Sections come from the content, layout comes from the reference or base (locked 2026-12-20).** Start every page from the approved reference/base code and keep its section layouts: that is what makes the result as good as the inspiration. Do not invent layouts from scratch. For each block of `content/<slug>.json`, pick the section that fits it best and fill it; adapt item counts to the real items (7 services = 7 cards), delete sections with no content, add variants of existing sections where needed. Never pour content into a layout that does not fit.
- **Precedence of locked decisions:** `SCOPE.md` controls what is built; `SITEMAP.json` controls pages and sections; the reference is the style shell, kept by default; `BRAND-KIT.md` sets colours and overrides any shell element it marks "change for this project"; mocks only guide sections the reference lacks. No later step overrides an earlier lock without a written change in the log.
- **Never invent** reviews, ratings, prices, awards, credentials or guarantees. Mark any assumed fact on the page and in the handoff. Regulated trades (medical, legal, dental, financial): follow local ad rules (Dubai: DHA), no outcome claims, no unearned "specialist".
- **Never publish.** Preview only. No deploy, DNS or go-live until Hadi says yes for that exact version.
- **Banned fonts** unless the client has a written exception in `CONTEXT.md`: Inter, Geist, Poppins, Space Grotesk, Plus Jakarta Sans, Manrope, DM Sans, Outfit, Sora, Instrument Serif. Dr Ranen Rambrij has an exception: Instrument Serif + DM Sans.
- **One corner radius, one type scale, two fonts max.** Why: it is the cheapest way to look intentional.
- **Code build, Cloudflare host.** One page per service. Inline thank-you on forms. A city page only when it can be truly local.
- **All images go through the council hand-off to Codex** on Hadi's PC. Council is also used for brand ideas and QA, at fixed points only, never twice for the same check.
- **Chrome control** to look at pages, **Firecrawl** to research, **Playwright** (`scripts/audit-page.mjs`) to measure.
- Passwords and logins are never typed or committed. Raw client material goes in `private/`, git-ignored before the first commit.
- Every project has interlinked context files: `AGENTS.md` (hub with a file map), `CLAUDE.md` (`@AGENTS.md`), `CONTEXT.md`, `PRODUCT.md`, `DESIGN.md`, `WORKFLOW.md`.

## How to ask

Button questions (up to 4 per popup, 2 to 4 buttons, my pick first, marked "(Recommended)"). Research first so the buttons are real answers. Never ask what you can find yourself. Ask business questions **one at a time**. No popup tool: short numbered questions. After the confirm gate in phase 4, ask nothing except the visual approvals. State all assumptions once, in the handoff.

## Phases

State lives in `WORKFLOW.md` (schema in `references/stack-and-state.md`). Resume at the first incomplete gate. Tell Hadi in one line which phase and what happens next.

### 0. Setup check (tools, not questions)
Run the tool table in `references/stack-and-state.md`: Node, Chrome, Playwright, Impeccable, Taste, Hallmark linter, Lighthouse, ffmpeg, council seat, `gh`. Smoke-test each, record the working command, install what is safe (`npx skills add nutlope/hallmark -g`, `npm i -D playwright`). A missing required tool (Node, Chrome, Impeccable) stops the run with one clear message. A missing optional tool selects its fallback and is written in `WORKFLOW.md`. Ask Hadi to choose "Always allow" on permission prompts so the build runs without interruptions.

### 1. Lane
First popup: "Do you have a template?"
- **Yes (or a saved base exists for this trade):** template lane, the fast route (target about 1 hour). Read `references/base-templates.md`: fill named content slots from the facts, set tokens, drop in real photos, never let the AI invent layout. Pick the template, copy it, then still run phase 2 research and the facts (a template with the wrong facts is worse than none), run phase 4, skip the reference breakdown and the mock redesign, and go to phase 6 with the template's tokens. Revalidate the new business's facts, proof and contact route.
- **No:** ask "Do you have a reference?" Yes, image or link / No, create from scratch (Recommended when none) / Show me options from the best competitors.
Every finished site is saved as a template at the end (phase 9).

### 2. Facts, competitors, reference (research first)
1. Ask only: business name and city (or Google profile or website link), and the reference. Nothing else yet.
2. **Research silently, in parallel:** the business (services, hours, real reviews, team and credentials, logo, colors, photos), the industry's own words and ad rules, and **competitors**: the top 3 sites ranking for "{main service} {city}" plus 2 best-designed sites in the trade (Firecrawl, then open each in Chrome). Write `private/COMPETITORS.md`: pages, shared sections and trust signals, offers and calls to action, fonts and colors, speed, what they do badly, and a short "how we beat them" list. Never copy their text or images.
3. **Fill the info block from research, then ask only what is still missing, one question at a time:** business name as branded, industry, phone, full address, primary city, owner first name, Google rating, review count, brand color hex, services, anything to say or avoid. A skipped answer is researched. Write the result to `docs/onboarding.json` (sanitized facts only).
4. **Reference lane:** capture the reference at 1440, 820 and 390 if it is a live site; if it is one desktop image, say tablet and phone are designed from the course rules and the direction. Write `private/reference/BREAKDOWN.md` using `references/course-design-rules.md`: sections in order and each one's job, type (families, sizes, weights, scale), spacing rhythm, grid, colors, radius, imagery treatment, motion (what moves, order, timing), micro-interactions, and the one memorable idea. Live site or video: `modules/feel-creation`. Image: `modules/reference-clone` (measure only). Keep the target images in `private/reference/`.
5. **From-scratch lane:** write `private/DIRECTION-BRIEF.md` instead: the one idea only this business has (story, place, method, proof); what the visitor came to do and the single main action; 3 sites in the trade and 3 outside it for ideas, never copied; one palette, two fonts, one radius and one hero idea, each with a reason. Check it against `references/quality-gallery.md`.
6. **Goals in every lane:** loads fast, ranks well, says what the business does on the first screen, has a real call to action on every screen, is built to grow revenue. Make a soft tint of the brand color (about 7% alpha) for backgrounds.

### 3. Look and backend (popups)
- **A. Look and feel.** Make three real hero options A, B, C as quick static HTML pages rendered to screenshots with Chrome (not text sketches), using the business's trade, city, call to action and trust marks. Then ask: hero style (A, B, C or "match the reference", Recommended), light, dark or light with dark sections, overall style (clean and modern, bold, warm, premium serif). Hadi picks by looking. GATE.
- **B. Backend and the one main action.** WhatsApp with the form answers prefilled in the chat (default, no server), GHL, or Digital Home. Contract and tests: `references/stack-and-state.md`.
- **C. Feature ideas:** propose 2 to 4 interactive features that fit this trade and ask Hadi about each, then go through every row of `references/principles-library.md` one at a time with a recommendation. Record answers in `SITEMAP.json` `features`.
- **D. Only real gaps:** missing phone, address, hours, prices, photos, booking target.

### 4. Plan the pages, then confirm
Run `modules/sitemap-builder` (Home, one page per service, About, Contact, privacy, 404) and `modules/website-pass` (writes `content/<slug>.json` per page from the facts). Pick fonts and colors with `modules/brand-kit` rules (no banned fonts). Write `SCOPE.md` (pages, backend, main action, goals, what is out). Then one short summary (business facts, main keyword, sitemap, design choices and fonts, backend, gaps and how they are handled) and a popup: "Ready to build?" Go (Recommended) / Change something. After Go, no more questions except visual approvals.

### 5. Direction and mock (visual approval)
1. `/impeccable init` (writes `PRODUCT.md`) then `/impeccable shape`. Pick the mode by what the visitor came to do: Persuade (leads and sales, usual for clinics and services), Experience (portfolio and showcase), Operate, Read. Use Persuade with Experience touches in the hero for local services.
2. Pull the client's real photos and logo **first**. They are ground truth for the image prompts. Then brand kit on one page (`modules/brand-kit`; one blind council direction for fresh eyes), then image prompts (`modules/media-gen`), then mocks (`modules/design-mocks`: one per distinct layout: Home, service, About, Contact), via council to Codex. If the Codex seat is down, build static HTML mocks and say so.
3. **Style sheet first:** before any page is built, show one style sheet picture of the re-branded look (fonts, colours, buttons in all states, cards, icons, form fields, hover and reveal animations). If he dislikes buttons or motion, fix them once here for every page.
4. Show Hadi the **images only** (use `modules/reference-clone/scripts/sbs.mjs` to put the reference and mock side by side). GATE: wait for his explicit yes. Record the approved version in `WORKFLOW.md`.

### 6. Build
Use `/impeccable design` with the right mode, the approved mock, `BREAKDOWN.md` or `DIRECTION-BRIEF.md`, the course rules, and the content files. Project setup, tokens, chrome and Cloudflare config come from `modules/setup-website-project` under the contract at its top. Build **all pages**, in layers, never mixed in one prompt: structure, motion, interaction, polish, performance. Build independent sections and service pages in parallel once tokens and chrome are locked. Write copy in ordinary words (taste-copywriting style). Wire the `lib/contact` adapter and its events. Stop and tell Hadi if a phase passes its time budget; do not loop.

### 7. Score and fix loop (the practice loop)
Read `references/scoring-rubric.md`. Each round:
1. Run `node scripts/audit-page.mjs --url <preview> --out private/audit-N`. It captures 1440, 820 and 390 (first screen, scroll checkpoints, full page, flash-at-load) and measures banned or default fonts, contrast, overflow, tap targets, content stuck hidden, reduced motion, and a call to action above the fold.
2. Compare with the target. Use `sbs.mjs` section crops. Pixel diff only for regions that must match and for regressions.
3. Score every dimension with evidence, and run the Floor checks. Write `private/score-N.md`.
4. Fix the three biggest gaps only (`/impeccable critique`, then `layout`, `typeset`, `colorize` as needed). Re-measure only affected sections and widths.
5. Rounds: 3 by default, up to 2 more only while a named gap is measurably improving. Last round: one blind fresh-eyes review. Exit rules and the failure exit are in the rubric.
Show Hadi the **visual** before and after crops with three plain lines (what was off, what changed, why it looks better). This is how his eye improves.

### 8. Finish (one pipeline, each check once)
In this order, on the exact build that passed phase 7:
1. The one checker (Hallmark linter or Taste gate). Fix every Floor failure.
2. `modules/site-qa` (it calls `/impeccable polish`, `audit`, `clarify`, `harden` and `modules/hunt-hidden-errors` once each, with one council pass). Do not run them again here.
3. **Leftover sweep:** every page and component for `[` placeholders, "Lorem ipsum", `$[PRICE]`, any previous client's name, city, phone or tracking ID.
4. **Reviews:** real Google reviews only, exact text, first name. Fewer than three 5-star reviews found: leave the section out and say so.
5. **Page recipe:** service page = keyword H1, short intro, three sub-services, why choose us, areas served, `tel:` call link, four local FAQs. City page only if truly local; never a copy with the city swapped.
6. **SEO and AEO:** titles under 60 characters, descriptions 150 to 160, clean slugs, alt text, LocalBusiness schema (most specific type) with name, url, phone, address, areaServed, hours if known, founder and service list; Service and FAQ schema; logo URL as image. Details in `modules/launch-site` (website parts only).
7. **Performance:** Lighthouse mobile on Home and one service page: Performance 90+, report LCP, CLS, hero and font transfer bytes, and say they are lab results.
8. **Contact route end to end:** submit a test lead through the real adapter and confirm it arrives (or the WhatsApp message is correct, including Arabic and emoji); confirm each conversion event fires once.
9. `/impeccable document` writes `DESIGN.md`; `/impeccable extract` pulls shared components. Preview link: `modules/locallink`.
Tie approval to the build: record which build version passed the checker, QA and the contact test, and show Hadi that same version.

### 9. Handoff and template
Show Hadi the final **look** (screens). GATE: his explicit yes for that version. Then, under 250 words: what was built, what was assumed, and "Needs you" (only what tools cannot do: notification email or WhatsApp number check, real photos, domain, publishing, professional review of regulated content). Add "What this industry needed that this skill did not cover." Save the site as a template (checklist in `references/stack-and-state.md`) and append recurring fixes to the run log (`modules/audit-run-logs`). Final popup: What's next? Final pre-launch check (Recommended) / Design tweaks / Done.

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
| 6 | `modules/setup-website-project` | Scaffold, tokens, chrome, contact adapter, Cloudflare config (compact; old long version is `LEGACY-FULL.md`) |
| 6 | `modules/stack-migrate` | Move an existing project onto the standard stack |
| 8 | `modules/site-qa`, `hunt-hidden-errors` | The single QA pass and the deep error hunt |
| 8 | `modules/launch-site` | SEO and AEO, analytics, preview checks (website parts only) |
| any | `modules/locallink`, `cleanse-repo`, `update-context`, `push-everything`, `audit-run-logs` | Preview link, cleanup, context refresh, safe commit and push (secret and `private/` guard), recurring-mistake log |

## Files

- `references/stack-and-state.md`: stack, state, file chain, contact adapters, tools, time budgets, template export.
- `references/principles-library.md`: open library of feature questions; Hadi adds new principles over time.
- `references/base-templates.md`: base templates with content slots, the fast premium route.
- `references/scoring-rubric.md`: anchored scores, Floor checks, loop exit.
- `references/quality-gallery.md`: the bar for a 10.
- `references/course-design-rules.md`: design rules from the Zera Studio course.
- `references/premium-standards.md`, `references/prompts.md`: Hadi's standards and reusable build, redesign and fix prompts.
- `scripts/audit-page.mjs`: the measuring harness for phases 7 and 8.
