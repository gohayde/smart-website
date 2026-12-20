---
name: smart-website
description: One workflow that turns a reference (image or link) into a premium, award-level client website built in code. Website creation only: no contract, onboarding, upsell or offboarding. Researches first, asks only button questions, builds with Impeccable as the boss, scores the build against the reference in a fix loop, runs one checker, and hands off. Use when the user says smart-website, build a website from this reference, recreate this inspiration, or start the site for a client.
---

# /smart-website

Goal: from one inspiration (image or link) to a premium site, by a repeatable loop, not a lucky prompt. Taste is the product. The loop trains it: **break down, build, score against the reference, fix, repeat.**

## Ground rules

- **Short, simple English.** Hadi may write in Malayalam and English. Always answer in plain English.
- **Hadi approves visuals only:** the mock, the hero options and the final look. Never ask him to approve files, JSON or code. Every gate waits for his explicit yes. Approval for one version does not cover the next.
- **One boss for design: Impeccable.** Never run two builder skills on the same page. Taste skill gives the fact-based brief and, if Hallmark's linter is not usable, its finish gate. Hallmark's theme library is NOT used.
- **One checker only** (phase 7). Prefer `node <hallmark>/scripts/sloplint.mjs <page> --render` (needs Node 18+, `npm i -g puppeteer-core`, Chrome). If it will not run on its own, use Taste's gate. Record which one in `WORKFLOW.md`.
- **Never** invent reviews, ratings, prices, awards, credentials or guarantees. Mark any assumed fact on the page and in the handoff. Regulated trades (medical, legal, dental, financial): follow local ad rules (Dubai: DHA), no outcome claims, no unearned "specialist".
- **Never publish.** Preview links only. No deploy, no DNS, until Hadi says so for that exact version.
- **Banned fonts** (unless the client has a written exception in the project's `CONTEXT.md`): Inter, Geist, Poppins, Space Grotesk, Plus Jakarta Sans, Manrope, DM Sans, Outfit, Sora, Instrument Serif. Dr Ranen Rambrij has an exception: Instrument Serif + DM Sans.
- **One corner radius per site.** One type scale. Two fonts max.
- **Code build.** Host target Cloudflare Pages or Workers. One page per service. Inline thank-you on forms (no page jump). One page set per nearby area only when it can be genuinely local.
- **All images go through the council hand-off to Codex** on Hadi's PC (write prompts with `media-gen` style briefs). Council is also for brand ideas and QA at fixed points only. Never call council twice for the same check.
- **Chrome control** for visual checks of live and local pages. Firecrawl for research. Playwright scripts for automated diffs.
- Passwords and logins are never typed or committed. Raw client material goes in `private/` (git-ignored before the first commit).
- Every project has interlinked context files: `AGENTS.md` (hub with a file map), `CLAUDE.md` (`@AGENTS.md`), `CONTEXT.md`, `PRODUCT.md`, `DESIGN.md`, `WORKFLOW.md`.

## How to ask

Use button questions (up to 4 per popup, 2 to 4 buttons, my pick first, marked "(Recommended)"). Research first so the buttons are real answers. Never ask what you can find yourself. No popup tool: ask short numbered questions.

## Phases

State lives in `WORKFLOW.md` (phase, status, gate, date, notes, change log). Resume at the first incomplete gate. Give Hadi one line: which phase, what is next.

### 0. Setup check
Confirm web search and Firecrawl, Chrome control, Node, Impeccable and Taste skills are installed, and the council seat works (Codex). Missing one: say so once and continue what does not need it. Tell Hadi to choose "Always allow" so the build runs without interruptions.

### 1. First popup: "Do you have a template?"
- **Yes, template:** fast lane. Ask which template, copy it, swap content and brand, skip phases 2 and 4, go to phase 3.
- **No:** custom lane from a reference (below).
Every finished site is saved as a template in `templates/` at the end (phase 9).

### 2. Facts and reference (silent research)
**Info block (fill what you know, blank is fine; anything blank is researched, never asked):** business name as branded, industry, client website, Google Business Profile link, phone, full address, primary city, owner first name, Google rating, total review count, brand color hex, services (or "research"), anything to say or avoid. Ask the info block **one question at a time** (Hadi does not mind many questions, he wants them one by one). If he skips or leaves one blank, research it. Do not ask again mid-build. State all assumptions once, in the handoff.
**Always make a light tint of the brand color (about 7% alpha) for soft backgrounds.**
**Reference button question:** "Do you have a reference?" Yes, I have an image or link (Recommended when he has one) / No, create from scratch / Show me options from the best competitors.
- **Reference lane:** as below.
- **No-reference lane ("from scratch"):** there is nothing to copy, so the research makes the direction. Do the same silent research, then build a **direction brief** instead of a breakdown: (a) the one idea only this business has (its story, place, method, proof), (b) what the visitor came to do and the single main action, (c) 3 sites in the same trade and 3 from outside the trade found with Firecrawl, for ideas only, never copied, (d) one palette, two fonts, one radius and one hero idea, each chosen on purpose with a reason. Offer three hero mock options (popup A) built from the brief. The score loop in phase 7 then scores against the **direction brief, the course rules and the approved mock** instead of a reference image.
- **Goals in both lanes:** loads fast (Lighthouse mobile 90+, images sized and lazy, few fonts), ranks well (local SEO and schema in phase 8, one page per service), says what the business does on the first screen, has a real call to action on every screen, and is built to grow revenue (trust proof, one clear next step, tracked conversions).

Ask in plain text: business name and city, or their Google profile or website link, and the reference (image or link).
**Competitor research (always, both lanes):** find the top 3 sites ranking for "{main service} {city}" and 2 best-designed sites in the trade, using Firecrawl. Open each in Chrome. Write `private/COMPETITORS.md`: pages they have, sections and trust signals they share, offers and calls to action, fonts and colors, speed, what they do badly, and a short "how we beat them" list (what we add or do better). Never copy their text or images. Show Hadi the list as a short summary, with screenshots if useful.
Research silently: the business (services, hours, real reviews, team and credentials, logo, colors, photos), the top 3 sites ranking for "{main service} {city}", the industry's own words and ad rules.
Then break the reference down into `private/reference/BREAKDOWN.md` using `references/course-design-rules.md`: sections in order, story role of each, type (families, sizes, weights, scale), spacing rhythm, grid, colors, corner radius, imagery treatment, motion (what moves, in what order, timing), micro-interactions, the single "memorable" idea. Take full-page screenshots at 1440, 820, 390. Save the target as `private/reference/target-*.png` for scoring.

### 3. Popups (look, backend, gaps)
**Popup A, look and feel.** Draw an inline visual of three small hero mockups A, B, C adapted to the reference and this business (headline in the trade and city, the CTA, trust marks). Then ask: hero style (A, B, C or "match the reference exactly", Recommended), light or dark or light with dark sections, overall style (clean and modern, bold, warm, premium serif), inspiration (use my reference, show best competitors, paste another).
**Popup B, backend and the one main action:**
1. **WhatsApp with form answers prefilled in the chat** (default). The form answers become the first WhatsApp message via a `wa.me` link, so no server is needed.
2. **GHL** (forms and CRM sub-account).
3. **Digital Home** (backend repo `lukesbrave/digital-home-backend`).
Keep each as a swappable adapter in one `lib/contact` module, so changing it does not touch the pages.
**Popup C, only gaps:** missing phone, address, hours, prices, photos, booking target. Missing facts are assumed, marked and listed.

### 4. Confirm
One short summary: business facts, main keyword, sitemap (one page per service), design choices and fonts, backend, what you will pull in, gaps and how handled. Then a popup: "Ready to build?" Go (Recommended) / Change something. After Go: no more questions except the visual approvals below.

### 5. Plan, then mock (visual approval)
1. `/impeccable init` (writes `PRODUCT.md`), then `/impeccable shape`. Pick mode by visitor goal: Persuade (sales/leads), Experience (portfolio/showcase), Operate, Read. Local clinics and services are usually Persuade with Experience touches in the hero.
2. Brand kit on one page: colors, two fonts, one radius, buttons, icon style. Council gives one blind direction (fresh eyes).
3. Make the mock images (via council to Codex). Show Hadi **only the images**. Wait for his explicit yes. Record the approved version in the change log.

### 6. Build
`/impeccable design ...` with the right mode, the approved mock, `BREAKDOWN.md`, `references/course-design-rules.md` and the facts. Build in layers, never mixed in one prompt: structure, then motion, then interaction, then polish, then performance. Content is written from the facts (taste-copywriting style: ordinary words). Pull the client's real photos first. Keep the contact adapter. Time budget: stop and tell Hadi what is slow instead of looping.

### 7. Score and fix loop (the practice loop)
Repeat up to 6 rounds:
1. Screenshot the build at 1440, 820, 390.
2. Compare with the reference: `modules/reference-clone/scripts/diff.mjs` (pixel diff) and `measure.mjs` (measured sizes, spacing, type).
3. Score 0 to 10 on each: hierarchy, spacing and rhythm, typography, color and contrast, imagery, motion timing, micro-interactions, story flow, mobile. Write the scores and the three biggest gaps to `private/score-N.md`.
4. Fix the three biggest gaps only: `/impeccable critique`, then `layout`, `typeset`, `colorize` as needed.
5. Stop when every score is 8+ and no gap is material. Show Hadi the **visual** comparison (reference next to build). He judges the look only.
This is also how Hadi's eye improves: every round names what is off and why.

### 8. Checker and finish
- Run the one checker (see rules). Fix every Floor failure.
- `/impeccable polish`, `audit` (phone, keyboard, speed, contrast), `clarify` (words), `harden` (long text, empty states, failures).
- `modules/site-qa/MODULE.md` then `modules/hunt-hidden-errors/MODULE.md` ("there are at least N hidden errors"; one council pass).
- Local SEO and AEO: titles under 60 characters, descriptions 150 to 160, clean slugs, alt text, LocalBusiness schema (most specific type), Service and FAQ schema, click-to-call. Preview link: `modules/locallink/MODULE.md`. Launch and SEO checklist: `modules/launch-site/MODULE.md` (the website parts only).
- **Leftover sweep:** search every page and component for `[` placeholders, "Lorem ipsum", `$[PRICE]`, any previous client's name, city, phone or tracking ID. Fix all before handoff.
- **Reviews:** real Google reviews only, exact text, first name. Fewer than three 5-star reviews found: leave the section out and say so. Never fill it.
- **Service and city page recipe:** keyword H1, short intro, three sub-services, why choose us, areas served, call link (`tel:`), four local FAQs. One page per service. A city page only if it can be truly local (that town's own facts), never a copy with the city swapped.
- **Schema detail:** most specific business type, with name, url, phone, address, areaServed (city plus nearby), hours if known, founder, and a service list. Add Service and FAQ schema. Image is the client's logo URL.
- `/impeccable document` writes `DESIGN.md`. `/impeccable extract` pulls shared components.
- Chrome control: open the local preview, check every link and the form flow end to end at 3 widths.

### 9. Handoff and template
Show Hadi the final **look** (screens, not files). On his explicit yes: save the site as a template in `templates/<name>/` with a short note on what to swap. Then the handoff, under 250 words: what was built, what was assumed, and "Needs you" (only what tools cannot do: form notification email or WhatsApp number check, real photos, domain, publishing, professional review for regulated content). Add: "What this industry needed that this prompt did not cover." Final popup: What's next? Final pre-launch check (Recommended) / Design tweaks / Done.

## Modules (the whole website process lives here)

Each module is a detailed sub-process. Read the module when its phase starts. The modules are plain files (`MODULE.md`), not separate commands, so `/smart-website` is the one entry point.

| Phase | Module | What it does |
| --- | --- | --- |
| 2 | `modules/website-pass` | One messy paste of raw business info into content, layout and SEO per page |
| 2 | `modules/sitemap-builder` | Standard local-business page set, sections per page, keyword, action |
| 2, 5 | `modules/feel-creation` | Rebuild structure, rhythm and motion of a live inspiration site or video |
| 2, 7 | `modules/reference-clone` | Measure and diff a reference image into a locked style system (`scripts/measure.mjs`, `diff.mjs`) |
| 5 | `modules/brand-kit` | Colors, fonts, buttons, icons, radius on one approval page |
| 5 | `modules/design-mocks` | Full-page mock images per page, via the council to Codex |
| 5 | `modules/design-variant-images` | Several visual directions for one section |
| 5, 6 | `modules/media-gen` | Image and video prompts for everything the project needs |
| 6 | `modules/setup-website-project` | Style, content, stack, GitHub and Cloudflare setup |
| 6 | `modules/stack-migrate` | Move an existing project onto the standard stack |
| 8 | `modules/site-qa` | Full internal QA pass |
| 8 | `modules/hunt-hidden-errors` | "There are at least N hidden errors" deep review with a second model |
| 8 | `modules/launch-site` | SEO and AEO, domain, Cloudflare, go-live checklist |
| any | `modules/locallink` | Local preview link |
| any | `modules/cleanse-repo` | Remove junk and unused assets |
| any | `modules/update-context` | Refresh CONTEXT.md so it is fully true |

Where a module mentions the old 11-phase client workflow, contract, onboarding or upsell, ignore it: those live in Hayde-Skills and are not part of this workflow.

## Files

- `references/course-design-rules.md`: rules from the Zera Studio course (design only).
- `references/premium-standards.md`, `references/prompts.md`: Hadi's standards and reusable build, redesign and fix prompts (moved from Hayde-Skills).
