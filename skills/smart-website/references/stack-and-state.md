# Stack, state and handoffs

One place for the contracts every phase relies on. Why: the modules were written for an older workflow and each assumed different files and tools. These rules win over any module when they disagree.

## Precedence (highest first)
1. Hadi written decisions in the `WORKFLOW.md` change log (and a client written font exception in `CONTEXT.md`).
2. `SKILL.md` ground rules.
3. `SCOPE.md` (what is in or out, backend).
4. `SITEMAP.json` (pages, routes, sections per page).
5. `BRAND-KIT.md` and `DESIGN.md` (tokens, fonts, radius, buttons). `DESIGN.md` is written in phase 3 (`/smart-website:style`, `/impeccable document`) and updated, never created from scratch, in phase 8.
6. The reference, base template or direction brief (layout shell).
7. The approved mock (sections the reference lacks; in the from-scratch lane it locks the layouts).
8. Module text. Ignore any module part about manual-only runs, auto-deploy, approving JSON, client sends, or the old 11-phase workflow.

One source of business facts: `content/site.json` (name, phone, address, hours, socials, nav, footer, LocalBusiness data), re-exported by `src/lib/site-data.ts`. Route content lives in `content/<slug>.json`. Presentation lives only in the token file. A slot never holds a colour or font.

## Stack declaration (phase 0, once)
`AGENTS.md` carries one line: `Stack: astro-static` (the default since 2026-12-21), `nextjs-static`, `plain-html` or `other: <name>`, plus the build command and output folder (`dist/` for Astro, `out/` for Next.js). **Phase 0 looks at the existing repo first**: if `package.json` or the folder already holds a framework (`astro`, `next`, none), the declared line must match what is really there. `gate.mjs` reads `package.json` and fails on a mismatch (this is the Rambrij mistake: the repo and the skill disagreed and nobody checked). A new project gets `astro-static`. An existing project on another stack is kept unless Hadi decides to migrate (`modules/stack-migrate`), and the choice is logged in `WORKFLOW.md`. **Options:** `astro-static` (default for brochure and local-business sites: fastest, easiest to clone), `astro-static` with React islands (when part of a page is interactive, such as the stepped form, a tool or a 3D object), `nextjs-static` (static export, only when the site needs app features Astro islands cannot give; say why in `WORKFLOW.md`), `plain-html` (one page). `modules/stack-migrate` runs only when Hadi asks. For a non-default stack, the standard stack below still sets the rules (tokens, fonts, icons, host, contact adapter, no publishing); only the framework words change.

## Standard stack (one answer, so modules stop disagreeing)
- **Astro static output** (default `output: 'static'`), TypeScript, Tailwind v4 (`@tailwindcss/vite`). Why this stack: plain HTML with almost no JavaScript (fastest loads, best Core Web Vitals and local SEO), sections are reusable `.astro` components with typed props (the named slots of `references/base-templates.md`), and a finished site is saved as a template by copying its section components, tokens and schema.
- Sections: one file per section in `src/components/sections/*.astro`, props typed from `content/<slug>.json`. Shared pieces (card, button, form step) in `src/components/ui/`. Pages in `src/pages/` read their content JSON and place sections in `SECTION-MAP.json` order. Use native HTML for accordions (`<details>`) and tabs where possible.
- Interactivity: small islands only where needed (`client:visible` or `client:idle`): the one-question-at-a-time form, the mobile menu, sliders, the tool the brief asks for. React or Preact islands are allowed; nothing else ships JavaScript. Build on Radix primitives inside an island only when a real accessibility need exists.
- SEO: Astro sitemap integration, per-page `<title>`, description, canonical and JSON-LD from `content/site.json` and the page content only.
- Icons: **Phosphor** as inline SVG (`@phosphor-icons/core` or `phosphor-astro`); never Lucide.
- Fonts: self-hosted with Fontsource, never a Google Fonts request (faster, no flash).
- Motion: CSS (scroll-driven animation, `IntersectionObserver` reveals, view transitions) first; GSAP + ScrollTrigger in an island for scroll scenes; Framer Motion only inside an existing React island; three.js only if the story needs 3D. Always honour reduced motion.
- Host: Cloudflare Workers static assets (`wrangler.jsonc` with `assets.directory` set to `./dist`). No server adapter unless a scope decision says the site needs server features; forms go to the contact adapter, not an Astro endpoint.
- **Preview link:** a Cloudflare `pages.dev` address with a readable project name (for example `dr-ranen-rambrij.pages.dev`; a subdomain in front of the shared domain is normal and fine), named in `:setup` and written as `Preview project:` in `WORKFLOW.md`. Previews are `noindex` until Hadi says go-live; the flip steps live in `WORKFLOW.md` under `## Go-live flip`.
- **Preview only.** Local server or a protected preview URL. No production deploy, no DNS, no publish, until Hadi says yes for that exact version.
- Plain HTML only when the client asked for it or the site is one page.

## Project state files
`WORKFLOW.md` is the only record of phase status and approvals. This skill owns it.
```
# <Client> website workflow
Lane: reference | scratch | template   Checker: sloplint | taste-gate   Backend: whatsapp | ghl | digital-home
| # | Phase | Status | Gate | Version approved | Date | Active time | Notes |
## Change log
- <date> <what changed, who approved, which build version>
```
Statuses: not started, in progress, waiting for Hadi, done. Write a `pending` line before any step that cannot be undone.

## The chain that feeds every module (who produces what)
| File | Written by | Used by |
| --- | --- | --- |
| `docs/CLIENT-BRIEF.md` (the client's own words, verbatim, never summarised; the source of truth for every fact) | Phase 2 (`/smart-website:research`) | every copy change; `check-brief.mjs` |
| `docs/onboarding.json` (the facts file; sanitized business facts only, no passwords) | Phase 2 intake and research | sitemap-builder, brand-kit, website-pass, launch-site |
| `SCOPE.md` (short: pages, backend, main action, goals, what is out) | Phase 4 confirm | setup-website-project, launch-site |
| `private/COMPETITORS.md`, `private/reference/BREAKDOWN.md` or `private/DIRECTION-BRIEF.md` | Phase 2 | phases 3 to 7 |
| `SITEMAP.json` | Phase 4 (sitemap-builder) | design-mocks, build |
| `content/<slug>.json` per page | Phase 4 (website-pass) | design-mocks, build |
| `BRAND-KIT.md`, `DESIGN.md` | Phase 3 | build, scoring |
| `private/score-N.md` | Phase 7 | handoff |
| `RHYTHM.md`, `private/REQUIRED-SECTIONS.md`, `private/rhythm-strip.png`, `private/CUT-LOG.md` | Phases 4 and 5 (`references/cohesion.md`) | build, scoring |
These are working files. Hadi never reviews them; he only approves pictures.

## Contact adapter contract (`lib/contact`)
WhatsApp conversion: verify the destination number and the full URL-encoded draft (including Arabic and emoji); show a "Continue in WhatsApp" state; emit `click_whatsapp` exactly once per real click and never on invalid or duplicate attempts. `lead_submit` is only for an accepted backend submission (GHL or Digital Home). Test both the event and its absence.
One module, three adapters, same interface, so pages never change when the backend does.
- Interface: `submitLead(fields) -> { ok: boolean, destination: string }`, `trackEvent(name, params)`.
- **WhatsApp prefilled (default):** build `https://wa.me/<number>?text=<encoded message made from the form answers>`. Open it on submit. No server. Test: link opens with the right number and the full message, including Arabic and emoji.
- **GHL:** POST the form to the GHL form or webhook for the client's sub-account. Test: submit a test lead, confirm it appears in GHL.
- **Digital Home:** POST to the lead endpoint of `lukesbrave/digital-home-backend`. Read that repo's README for the exact route and fields before wiring; do not guess. Test: submit, confirm the record.
- **Always:** inline thank-you state (no page jump), validation, double-submit guard, error state that shows the phone number as a fallback, honeypot spam field, and a form payload size limit.
- **Event names:** `lead_submit`, `click_call`, `click_whatsapp`, `click_booking`. Each fires once. Verify in the preview before handoff.
- A click is not proof. The check passes only when the lead is seen arriving (or the WhatsApp message is seen correct).

## Pages in scope (every project)
Home, one page per service, About, Contact, a legal page (privacy), 404, thank-you state. Home first (the default): mock, build and score Home; the other pages follow in `/smart-website:pages` from the same design, at least at 1440 and 390.

## No time targets
Quality first. There is no time budget or speed lane. Log real active time per phase in `WORKFLOW.md` only for information. Never skip a check or a gate to save time.

## Preview checks on every push
`node scripts/preview-check.mjs --urls <routes>`: cohesion checks (rhythm, raw hex, fluff budget) plus audit Floor checks (overflow at 320/390/820/1440, console errors, focus order, reduced motion) and state and section screenshots. The `push-everything` module runs it first and stops the push on failure.

## Phase 6 layer exit checks (each layer must pass before the next)
- Structure: `npm run build` makes the output folder declared in `AGENTS.md` (`dist/` for Astro), every route returns 200, no overflow at 1440 and 390, all content slots validated.
- Motion: reveals fire, nothing stuck at opacity 0, reduced motion shows all content.
- Interaction: mobile menu, accordions, form, `lib/contact` adapter and visible focus states work.
- Polish and performance: tokens match `DESIGN.md`, real assets wired, hero media preloaded, Lighthouse mobile 90 or more.

## Local-search readiness (the preview deliverable)
Ranking and revenue are post-launch outcomes; the preview must be ready for them. Check on the static export: route inventory matches `SITEMAP.json`, internal links resolve, every page has a unique title (under 60) and description (150 to 160), structured data comes only from real facts, canonicals point at the known production URL, and the preview host is `noindex` and never appears in production metadata. Service-page sections and FAQ counts follow the real offering; never pad to reach a count.

## Tools (phase 0 checks each and records the working command)
| Tool | Check | If missing |
| --- | --- | --- |
| Node 22+ | `node -v` | Stop; ask Hadi |
| Chrome or Edge | launches headless | Stop |
| Playwright | `node scripts/audit-page.mjs --help` | `npm i -D playwright` in the project |
| Impeccable plugin | `/impeccable` is listed | Stop; it is the design boss |
| Taste skill | `design-taste-frontend` listed | Use Impeccable only |
| Hallmark linter | `node ~/.claude/skills/hallmark/scripts/sloplint.mjs --help` (install: `npx skills add nutlope/hallmark -g`; browser checks also need `npm i -g puppeteer-core`) | Use Taste's gate |
| Lighthouse | `npx lighthouse --version` | Install on first use |
| ffmpeg | `ffmpeg -version` | Needed only for video frames |
| Gemini (runs every Impeccable command) | `probe-gemini.mjs`: a REAL unattended run in a throwaway worktree that must write a patch; result `ok`, `blocked (reason)` or `missing` | Ask the one fallback card in `:setup` (Codex, then Claude) and record it in `private/fallback.json` |
| Council seats (Codex, Gemini) | `ask.py --check` for each | Record `Council seats: <seat ok or missing, ...>` in `WORKFLOW.md`. Missing Codex: ask Hadi once for a fallback (HTML mocks by hand). Missing Gemini: Codex or Claude fills the seat; never promise a hand-off to a seat that is down |
| `gh` | `gh auth status` | Push is manual; tell Hadi |
Record the chosen checker once in `WORKFLOW.md`. Never run both.

## Template export
Promotion, not a copy. A site becomes a base only after the checks in `references/base-templates.md` (qualification) pass. `templates/` lives in this repo at `templates/`.
