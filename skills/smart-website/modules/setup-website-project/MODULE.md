---
name: setup-website-project
description: Phase 6 build step of /smart-website. Scaffolds the Astro static project (or the stack declared in `AGENTS.md`), tokens, site chrome, per-section components, contact adapter, Cloudflare static assets config, GitHub repo and context files (AGENTS.md hub). Read when a project is being created or continued. The old full manual runbook is kept in LEGACY-FULL.md for reference only.
---

> **/smart-website contract (wins over everything below):** (1) Do not stop for JSON, file or design-system approvals. Hadi approves pictures only (mock, final look). Ignore "never invoke another skill" and "the user runs every skill manually": `/smart-website` calls the skills itself. (2) Stack is `references/stack-and-state.md`: Astro static (or the stack declared in `AGENTS.md` for an existing project; read Next.js wording in `LEGACY-FULL.md` as reference only), Phosphor icons, Fontsource, Cloudflare Workers static assets. Ignore OpenNext, Lucide and auto-deploy. (3) Preview only: never deploy or publish unless Hadi says yes for that exact version. (4) The context loader path is `<smart-website skill folder>/modules/setup-website-project/scripts/context.mjs` (usually `~/.claude/skills/smart-website/...`). (5) Missing files (`scripts/audit-run-logs.mjs`, `docs/DESIGN-DIRECTION.md`) are optional; skip them. Use this module for scaffold, tokens, site-data, site chrome, contact adapter and Cloudflare config; skip its manual hand-off gates.

# Setup Website Project (build step)

Compact runbook. Everything the old module did that still applies in `/smart-website` is here; the long original (routes, manual gates, OpenNext deploy, intake) is in `LEGACY-FULL.md` and is reference only.

## Inputs (already produced by earlier phases, do not ask again)
`docs/onboarding.json` (facts), `SCOPE.md`, `SITEMAP.json`, `content/<slug>.json`, `BRAND-KIT.md`, approved mock images, `private/reference/BREAKDOWN.md` or `private/DIRECTION-BRIEF.md`, `PRODUCT.md`. Read `CONTEXT.md` first if it exists and write confirmed facts into it as you go.

## Steps
1. **Folder.** Use the current folder if it is the project; if it is a broad parent folder, create `<business-slug>-website`. Never create files in a parent workspace and never delete unrelated files.
2. **Git safety first.** Write `.gitignore` (`private/`, `.env*`, `docs/contract*`, `out/`, `dist/`, `node_modules/`, `.next/`, `.astro/`) before the first commit and move any private file into `private/`. Bootstrap the repo with `node scripts/bootstrap-github-repo.mjs --root <root> --slug <slug> --private` (aborts safely if `gh` is not signed in). Commit at each working milestone (tokens locked, hero approved, pages built, each big fix).
3. **Scaffold** the stack from `references/stack-and-state.md`: `npm create astro@latest` (empty template, TypeScript strict), Tailwind v4 via `@tailwindcss/vite`, Phosphor icons as inline SVG, Fontsource self-hosted fonts with `font-display: swap` and size-adjusted fallbacks, the Astro sitemap integration, islands only where interaction needs them, GSAP + ScrollTrigger only where a scroll effect is justified, Lenis only if it improves feel and respects reduced motion. **Existing repo:** keep the stack it really has (see phase 0); never scaffold over it.
4. **Tokens.** Colors (with roles and a soft tint), the two fonts, one radius, spacing and type scale go in CSS variables / Tailwind theme from `BRAND-KIT.md`. Nothing is hard-coded in components.
5. **Structure.** Every section is its own component file (`src/components/sections/Hero.astro`, `Services.astro`, `Proof.astro`, `Faq.astro`, `Cta.astro` ...) with typed props from the content JSON so it can be reused in another client project. All media in one assets folder (default `public/assets/`), linked in `AGENTS.md`. Use the client real logo (SVG first). Never invent a replacement.
6. **Chrome and contact.** Header, footer, mobile menu, sticky mobile call to action, branded WhatsApp widget (only if the client has a confirmed WhatsApp number) in the client palette (confirmed number, truthful prefilled message, accessible label, 44 px tap target, safe-area spacing, no overlap with cookie banner or CTAs). Wire `lib/contact` adapter and analytics events per `references/stack-and-state.md`.
7. **Pages.** Apply each page content JSON once, to its own route and section ids only; keep shared header, footer and business schema from the homepage JSON. Record backend account, form and calendar ids in `WORKFLOW.md`.
    Build every page in `SITEMAP.json` (including legal pages and 404). Apply each page's content JSON once, to its own route and section ids.
8. **Context files.** Write `AGENTS.md` as the hub (file map table at the top, business summary, goal, audience, sitemap, colors and fonts, process, media folder, stack, truthfulness and file-safety rules, final reporting). Then `node scripts/scaffold-adapter-files.mjs --root <root> --project-name "<name>"` for the short pointer stubs (CLAUDE.md, .cursor, .windsurfrules, .antigravity). Adapter files stay short and point to AGENTS.md. DESIGN.md is written in phase 3 by the owner skill listed in `SKILL.md` and is the only source of design truth; this module only reads it.
9. **Hosting config (no deploy).** Static output, Wrangler with assets from `dist/`: run `node scripts/setup-cloudflare.mjs --root <root>` (writes `wrangler.jsonc` and the `preview` and `deploy` scripts; it never deploys). No OpenNext, no server adapter. Deploy only to a protected, non-indexed preview and only when the workflow asks. Never connect Git auto-deploy to a production domain. Never claim hosting is live without Hadi seeing it work.
10. Hand back to the workflow (phase 7). Report build result and preview id. Do not edit the phase table.

## Layer exit table
See `references/stack-and-state.md` (Phase 6 layer exit checks). Each layer passes before the next starts. Scripts are called as `<skill-dir>/modules/setup-website-project/scripts/<name>.mjs`.

## Rules that stay
- Content truthfulness: no invented reviews, ratings, prices, credentials. Mark assumed facts.
- Do not switch frameworks on an existing project unless asked.
- Reusable components, one assets folder, real logo, no placeholder text left behind.
