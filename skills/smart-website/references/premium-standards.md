# Premium website standards (Hadi's notes)

Read before phases 3, 5, 6 and 7. Every GoHayde site must meet these. They come from Hadi's notes on agency courses and videos.

## What "premium" means
- Strong visual hierarchy: one clear focus per screen.
- Consistent typography: two fonts, one type scale, no stray browser defaults.
- Real imagery: the client's own photos, or generated images that look real and specific. No generic stock.
- Generous whitespace.
- Colors that support the brand's message.
- Intuitive navigation: a visitor finds booking or contact in one tap.
- Contact info and testimonials prominent, to build trust.
- Responsive on every screen size.
- Loads fast (Lighthouse mobile performance 90+).

A visitor judges in seconds on five things: first impression, perception, trust, clarity, brand positioning. Check every page against all five.

## Research and brief (before design)
- Research the niche: how top agencies and the best competitors position themselves.
- Decide the color language, the hero treatment and the typography on purpose, with a reason for each.
- Iterate on aesthetic, branding, structure and visual language until they fit together.

## Story map
Map the story before the layout: what each section does to move the visitor one step closer to booking. If a section has no role, cut it.

## Layout and motion rules
- Columns and grid first; motion comes after the layout works.
- Scroll reveal introduces content. Staggered motion controls the flow of attention. Sequencing and timing decide what the eye sees first.
- Hover states react to the cursor. Micro-interactions confirm actions (button press, form sent).
- Parallax adds depth, used sparingly.
- GSAP + ScrollTrigger for scroll-based behavior; Framer Motion for simple reveals.
- three.js only when a 3D element truly serves the story. Never for decoration.
- Always respect prefers-reduced-motion, and keep motion light on phones.

## The layered method (how to prompt and fix)
Build and fix in layers, in this order: structure, motion, interaction, polish, performance. Do not mix layers in one prompt.

For each layer: **diagnose** what is wrong first, then **prompt in detail**, then **review** the output in the browser, then **approve and preview**.

A detailed prompt names:
- Role (senior front-end developer and designer)
- Tech stack (Next.js, Tailwind, GSAP, three.js only if needed)
- Specifications (sizes, timings, breakpoints)
- Constraints (what must not change)
- The exact text of the section being changed, pasted in

## Common mistakes
- Expecting perfection from the first prompt. Plan for 2 or 3 passes per layer.
- Prompting before diagnosing. Say exactly what is wrong before asking for a fix.

## AI slop to avoid
Default purple or blue gradients, emoji as icons, three identical feature cards, vague claims ("quality you can trust"), stock handshake photos, centered everything, every section the same height, fake stats.

## Sources to mine later
- Esker Designs prompt library: https://www.eskerdesigns.com/yt/prompt-library/thank-you/ (prompts to compare against ours)
- Hadi's two downloaded design courses (see the design-learning plan in project memory)
