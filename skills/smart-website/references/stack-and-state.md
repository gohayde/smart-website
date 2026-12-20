# Stack, state and handoffs

One place for the contracts every phase relies on. Why: the modules were written for an older workflow and each assumed different files and tools. These rules win over any module when they disagree.

## Precedence (highest first)
1. Hadi's written decisions in the `WORKFLOW.md` change log (and the client's written font exception in `CONTEXT.md`).
2. `SKILL.md` ground rules.
3. `BRAND-KIT.md` and `DESIGN.md` (colors, fonts, radius, buttons).
4. `SITEMAP.json` (pages, routes, sections per page).
5. The approved mock (only for sections the reference does not have).
6. The reference or direction brief (style shell: layout, feel).
7. Module text. Where a module says "the user runs every skill manually", "auto-deploy", "approve the JSON", or points at the old 11-phase workflow, ignore that part.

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

## Time budget (active agent time; stop and tell Hadi what is slow instead of looping)
Phase 2 to 4: 1 hour. Phase 5: 1 hour. Phase 6: 3 hours. Phase 7: 1.5 hours. Phase 8: 1 hour. Log real time per phase in `WORKFLOW.md`.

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

## Template export (phase 9, basic version; harden after the first shipped site)
Copy the project to `templates/<name>/`. Strip: client names, phone, address, reviews, photos, logo, tracking IDs, keys, `private/`. Keep tokens (colors, fonts, radius, spacing), components, the contact adapters and the QA scripts. Add a `SWAP.md` listing what to replace. Smoke test: it builds with placeholder content and the checker passes.
`templates/` lives in this repo at `templates/`.
