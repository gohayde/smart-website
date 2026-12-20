---
name: stack-migrate
description: Convert/migrate an existing project (any stack — CRA, Vite+React, plain HTML, Next Pages Router, etc.) into the standard architecture — Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, Radix UI, Phosphor icons, Framer Motion, GSAP + ScrollTrigger, Lenis smooth scroll — and set it up for Cloudflare Workers deployment. Use when the user says "migrate this to our stack", "convert to Next.js", "set up the standard architecture", "port this project", or names this specific stack combination.
---

# Stack Migrate

> In /smart-website mode, skip the OpenNext setup: check the site can be a static export; if it needs server features, stop and raise it as a scope decision.

> **Where this fits:** part of `/smart-website`. Phase 6, only when an existing client site must move onto the standard stack before the rebuild. In workflow mode, skip section 5's OpenNext setup: check the site can be a static export and hand off to `setup-website-project`'s preview deploy. If it needs server features, stop and raise it as a scope decision.

Converts a project to this target architecture:

**Frontend**: Next.js App Router, React, TypeScript, Tailwind CSS, Next.js file-based routing
**UI**: shadcn/ui, Radix UI, Phosphor icons
**Motion**: Framer Motion (default/premium animation), GSAP + ScrollTrigger (heavier scroll effects), Lenis (smooth scroll)
**Deployment**: Cloudflare Workers

## 0. Assess before touching anything

Read the existing project first — package.json, routing setup, component structure, styling approach. Identify:
- Current framework (Vite/CRA/plain React/Next Pages Router/static HTML/etc.)
- Current router (react-router-dom, Pages Router, none)
- Current styling (CSS modules, styled-components, plain CSS, Tailwind already)
- Existing UI library (MUI, Chakra, custom, none)
- Existing animation libs already in use
- Whether TypeScript is already set up or needs adding

State a one-line migration read before proceeding: **"Migrating from \<current stack> to Next.js App Router + Tailwind + shadcn/ui + Framer Motion/GSAP/Lenis, targeting Cloudflare Workers."**

If the project is large/complex (many routes, heavy custom animation, non-trivial state management), use `AskUserQuestion` (not plain text) to confirm before proceeding:

- **Migration approach** — full rewrite in one pass, or incremental migration with the plan confirmed first. Recommend incremental for large/complex projects.
- **Route structure** — preserve the existing route structure exactly, or allow restructuring if the migration reveals a cleaner grouping.
- **Light/dark default and base color** for `shadcn/ui init`, when not obvious from the source project.
- **Anything to deliberately keep** — e.g. an existing animation library or state approach the user wants preserved rather than ported.

For small/simple projects, proceed directly without stopping to ask, per the general "don't over-ask" rule. Don't silently discard working functionality — port behavior, not just markup.

## 1. Scaffold Next.js App Router

- Use `create-next-app` with TypeScript, Tailwind, App Router, ESLint enabled, `src/` directory convention matching the existing project if it had one.
- Do not use Pages Router. Every route goes under `app/`.
- Preserve the existing route structure by mapping old routes (React Router paths, old Pages Router files) to `app/<segment>/page.tsx`. Use route groups `(group)` and parallel/intercepting routes only if the source project actually needs that pattern — don't add complexity that wasn't there before.
- Convert client-only components (anything using hooks, browser APIs, event handlers) to have `"use client"` at the top. Keep everything else as Server Components by default — do not blanket-mark every file `"use client"`.

## 2. Styling: Tailwind CSS

- Port existing design tokens (colors, spacing, radii, fonts) into `tailwind.config.ts` theme extension rather than leaving them as magic values in components.
- Replace CSS modules / styled-components / plain CSS with Tailwind utility classes. For genuinely complex one-off styles that don't fit utilities, keep a minimal global CSS file — don't force everything into `className` soup.
- Remove the old styling library's dependency and build config once migration of a component is verified visually.

## 3. UI: shadcn/ui + Radix UI + Phosphor

- Init shadcn/ui (`npx shadcn@latest init`), matching the existing color scheme/theme where possible (ask the user for light/dark default and base color if not obvious from the source project).
- Map existing UI primitives (buttons, dialogs, dropdowns, tooltips, etc.) to the shadcn/ui equivalents backed by Radix. Don't hand-roll primitives shadcn already provides.
- Replace any existing icon set with `@phosphor-icons/react`.
- Only add the specific shadcn components actually used by the project (`npx shadcn add <component>`) — don't bulk-install the entire registry.

## 4. Motion

Pick per-effect, not per-project — these three coexist:

- **Framer Motion**: default choice for component-level animation — page transitions, hover/tap states, layout animations, entrance/exit, list reordering. Use `motion/react` primitives and `AnimatePresence`. This should cover the majority of animation needs.
- **GSAP + ScrollTrigger**: reach for this only for effects Framer Motion doesn't do well — pinned sections, scrubbed/timeline-driven scroll sequences, complex staggered SVG/path animation, horizontal scroll sections. Wrap GSAP context setup in `useGSAP` (from `@gsap/react`) or a `useEffect` with proper cleanup (`gsap.context().revert()`), and always guard with `"use client"`.
- **Lenis**: one global smooth-scroll provider (`lenis` / `@studio-freight/lenis` or the current maintained package) mounted once near the root layout, synced with GSAP ScrollTrigger's `scrollerProxy`/`ScrollTrigger.update` on Lenis's `scroll` event so pinned/scrubbed GSAP effects stay in sync with the smooth scroll. Don't mount Lenis per-page — one instance for the whole app.

Port existing animations (CSS transitions, other animation libraries) to the appropriate tool above rather than leaving mixed animation systems in place.

## 5. Cloudflare Workers deployment

- Use `@opennextjs/cloudflare` (OpenNext's Cloudflare adapter) to build and deploy the Next.js App Router app to Cloudflare Workers — this is the current supported path for full Next.js (including SSR/route handlers) on Workers, not `next export`.
- Add the adapter, `wrangler.toml`/`wrangler.jsonc` config, and the `deploy`/`preview` scripts (`opennextjs-cloudflare build`, `opennextjs-cloudflare deploy`) to package.json.
- Flag any Node.js-only APIs in the codebase (fs, native Node modules) that won't run on Workers' runtime — these need replacing with Workers-compatible or edge-safe equivalents before deploy will succeed.
- Do not actually run `wrangler deploy` / push to Cloudflare without explicit user confirmation — scaffold and verify locally (`opennextjs-cloudflare preview`) first.

## 6. Verify

After migration:
- `npm run dev` — confirm the app boots and every migrated route renders.
- `npx tsc --noEmit` — no type errors.
- `npm run lint`
- `npm run build` then `opennextjs-cloudflare preview` — confirm it builds and runs under the Workers runtime, not just Node.
- Spot-check that Framer Motion / GSAP / Lenis interactions actually fire correctly in the browser, not just that the build passes.

## Non-goals

- Don't introduce state management libraries, testing frameworks, or other dependencies the source project didn't have unless asked.
- Don't restyle or redesign during migration — this skill ports architecture, not visual direction. If the user also wants a redesign, treat that as a separate follow-up (see design-taste-frontend or impeccable skills).
- Don't migrate a backend/API layer that isn't part of the frontend rendering stack unless it's tightly coupled (e.g. Next.js Route Handlers replacing an old Express layer used only by this app).
