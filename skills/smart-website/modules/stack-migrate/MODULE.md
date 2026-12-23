---
name: stack-migrate
description: Move an existing project (CRA, Vite+React, plain HTML, Next.js, etc.) onto the standard /smart-website stack, Astro static + Tailwind + Phosphor + islands, hosted as Cloudflare Workers static assets. Use only when Hadi says yes to migrate an existing site (the stack line in AGENTS.md must be changed and logged), or when a base template source is on another stack.
---

# Stack Migrate (to Astro static)

> **Where this fits:** `/smart-website` phase 0 or 6. The default stack is `astro-static` since 2026-12-21 (`references/stack-and-state.md`). Never migrate silently: phase 0 reads the real repo, and a project on another stack stays on it unless Hadi says yes. A yes is logged in `WORKFLOW.md` and the `Stack:` line in `AGENTS.md` is changed in the same commit.

Target: **Astro static output**, TypeScript, Tailwind v4, Phosphor icons (inline SVG), Fontsource fonts, section components as `.astro` files with typed props, small islands only for interaction (form, menu, sliders, tools), GSAP + ScrollTrigger in an island for scroll scenes, Cloudflare Workers static assets. No server adapter unless a scope decision says the site needs server features.

## 0. Assess first
Read `package.json`, routing, components, styling, UI library, animation libraries, TypeScript. Write one line: "Migrating from <stack> to Astro static + Tailwind, Cloudflare static assets." If the site needs server rendering (logins, dashboards, API routes), stop: it is an app, not a marketing site; raise it as a scope decision (the dashboard stays on its own stack). Do not discard behaviour; port it.

## 1. Scaffold
`npm create astro@latest` (empty template, strict TypeScript) in a clean folder or alongside, then move content over. Map routes to `src/pages/` (React Router paths, Next `app/` or `pages/` routes become `.astro` pages; dynamic service pages use `getStaticPaths` over `content/*.json`). Keep URLs identical unless Hadi decides otherwise; add redirects for any that change.

## 2. Components
- Each section becomes `src/components/sections/<Name>.astro` with typed props. Pure markup components convert directly; React components with state become islands (`client:visible` or `client:idle`) only if they truly need JavaScript. Accordions and tabs become native `<details>` or CSS where possible.
- Shared pieces in `src/components/ui/` (one card, one button, one form step). No shadcn registry; build on the tokens in `DESIGN.md`.
- Icons: replace any set with Phosphor inline SVG.

## 3. Styling
Tailwind v4 through `@tailwindcss/vite`. Port colours, fonts, radius pair, spacing and the project's defined `--s-<name>` surface tokens (at least 3 surfaces + `default-surface:`, or legacy five surfaces) into one tokens file. Remove the old styling library once a component matches visually. No raw hex in section CSS (`scripts/check-cohesion.mjs tokens`).

## 4. Motion
CSS and `IntersectionObserver` reveals first, then GSAP + ScrollTrigger in an island for pinned or scrubbed scenes, Lenis only if it improves feel and honours reduced motion. Port existing animations rather than mixing systems.

## 5. Hosting config (no deploy)
`node modules/setup-website-project/scripts/setup-cloudflare.mjs --root <root>` writes `wrangler.jsonc` (assets from `dist/`) and the `cf:preview` and `cf:deploy` scripts. Never run `wrangler deploy` without Hadi's yes for that exact version.

## 6. Verify
`npm run build` makes `dist/`; every old route returns 200 (or a redirect); `npx astro check`; `node scripts/preview-check.mjs --urls <routes>`; spot-check each island in Chrome. Then update `AGENTS.md` (`Stack: astro-static`), `WORKFLOW.md` and the context files.

## Non-goals
No redesign during migration (port architecture, not visual direction). No new state or testing libraries. No backend migration.
