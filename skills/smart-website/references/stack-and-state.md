# Stack, state and handoffs

One place for the contracts every phase relies on. Why: the modules were written for an older workflow and each assumed different files and tools. These rules win over any module when they disagree.

## Precedence (highest first)
1. Hadi written decisions in the `WORKFLOW.md` change log (and a client written font exception in `CONTEXT.md`).
2. `SKILL.md` ground rules.
3. `SCOPE.md` (what is in or out, backend).
4. `SITEMAP.json` (pages, routes, sections per page).
5. `BRAND-KIT.md` and `DESIGN.md` (tokens, fonts, radius, buttons). `DESIGN.md` is seeded in phase 5 from the approved brand kit and updated, never created from scratch, in phase 8.
6. The reference, base template or direction brief (layout shell).
7. The approved mock (sections the reference lacks; in the from-scratch lane it locks the layouts).
8. Module text. Ignore any module part about manual-only runs, auto-deploy, approving JSON, client sends, or the old 11-phase workflow.

One source of business facts: `content/site.json` (name, phone, address, hours, socials, nav, footer, LocalBusiness data), re-exported by `src/lib/site-data.ts`. Route content lives in `content/<slug>.json`. Presentation lives only in the token file. A slot never holds a colour or font.

## Standard stack (one answer, so modules stop disagreeing)
- Next.js App Router with **static export** (`output: 'export'`), TypeScript, Tailwind, shadcn/ui on Radix.
- Icons: **Phosphor** (ignore Lucide in `stack-migrate`).
- Fonts: self-hosted with Fontsource, never a Google Fonts request (faster, no flash).
- Motion: Framer Motion for reveals; GSAP + ScrollTrigger for scroll scenes; three.js only if the story needs 3D.
- Host: Cloudflare Workers static assets (`wrangler.jsonc` with assets from `out/`). Skip OpenNext for a static export.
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
| `docs/onboarding.json` (the facts file; sanitized business facts only, no passwords) | Phase 2 intake and research | sitemap-builder, brand-kit, website-pass, launch-site |
| `SCOPE.md` (short: pages, backend, main action, goals, what is out) | Phase 4 confirm | setup-website-project, launch-site |
| `private/COMPETITORS.md`, `private/reference/BREAKDOWN.md` or `private/DIRECTION-BRIEF.md` | Phase 2 | phases 3 to 7 |
| `SITEMAP.json` | Phase 4 (sitemap-builder) | design-mocks, build |
| `content/<slug>.json` per page | Phase 4 (website-pass) | design-mocks, build |
| `BRAND-KIT.md`, `DESIGN.md` | Phase 5 | build, scoring |
| `private/score-N.md` | Phase 7 | handoff |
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
Home, one page per service, About, Contact, a legal page (privacy), 404, thank-you state. Mock one page per distinct layout (Home, service, About, Contact), not only Home. Build and score every page, at least at 1440 and 390.

## Time budget (active agent time, not waiting for Hadi; stop and tell him what is slow instead of looping)
| Lane | Phases | Budget |
| --- | --- | --- |
| Reference or from scratch | 2 to 4 together 1h; 5 1h; 6 3h; 7 1.5h; 8 1h | about 7.5h |
| Base template (fast lane) | 2 research 15m; 3 to 4 fill and validate 15m; 5-fast 15m (tokens, photos, populated Home screenshot); 6 build and 7-fast 15m; 8 finish 15m | 75m, target 60m |
Log real time per phase in `WORKFLOW.md`. Waiting for Hadi approvals is tracked separately.

## Phase 6 layer exit checks (each layer must pass before the next)
- Structure: `npm run build` makes `out/`, every route returns 200, no overflow at 1440 and 390, all content slots validated.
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
| Council seat (Codex) | `ask.py --check` | Ask Hadi once for a fallback (HTML mocks by hand); record it |
| `gh` | `gh auth status` | Push is manual; tell Hadi |
Record the chosen checker once in `WORKFLOW.md`. Never run both.

## Template export
Promotion, not a copy. A site becomes a base only after the checks in `references/base-templates.md` (qualification) pass. `templates/` lives in this repo at `templates/`.
