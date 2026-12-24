# Premium website standards (Hadi's notes)

Read before phases 3, 5, 6 and 7. Every GoHayde site must meet these. They come from Hadi's notes on agency courses and videos.

## What "premium" means (calm and loud alike)
- Strong visual hierarchy: one clear focus per screen.
- Consistent typography: two fonts, one type scale, no stray browser defaults.
- Specific imagery: real client photos, OR for brand-led loud trades (`electric-loud`, `bright-playful`), a cohesive mascot + custom illustrated icon set and hero illustration. Never generic stock or mixed clip-art.
- Deliberate pacing: generous whitespace for calm archetypes (`clinical-calm`, `editorial-warm`, `modern-minimal`, `luxury-dark`), OR bold full-colour section rhythm with disciplined padding steps for loud archetypes (`electric-loud`, `industrial-bold`, `bright-playful`).
- Colors that support the brand's message and trade — never recycled from the last project.
- Intuitive navigation: a visitor finds booking, quote or phone call in one tap.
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
- GSAP + ScrollTrigger for scroll-based behavior; CSS and IntersectionObserver reveals for simple ones.
- three.js only when a 3D element truly serves the story. Never for decoration.
- Always respect prefers-reduced-motion, and keep motion light on phones.

## The layered method (how to prompt and fix)
Build and fix in layers, in this order: structure, motion, interaction, polish, performance. Do not mix layers in one prompt.

For each layer: **diagnose** what is wrong first, then **prompt in detail**, then **review** the output in the browser, then **approve and preview**.

A detailed prompt names:
- Role (senior front-end developer and designer)
- Tech stack (Astro static, Tailwind, GSAP islands, three.js only if needed)
- Specifications (sizes, timings, breakpoints)
- Constraints (what must not change)
- The exact text of the section being changed, pasted in

## Common mistakes
- Expecting perfection from the first prompt. Plan for 2 or 3 passes per layer.
- Prompting before diagnosing. Say exactly what is wrong before asking for a fix.

## AI slop to avoid
Default purple or blue gradients, emoji as icons, three identical feature cards, vague claims ("quality you can trust"), stock handshake photos, centered everything, every section the same height, fake stats.


## Corner radius and type are the vibe
Corner radius and fonts change the feel of a site more than anything else. Pick **one radius scale** in the brand kit (for example buttons, cards, inputs and images all use the same value or a stated step of it) and use it everywhere. Never mix sharp and round corners by accident. **Recommend the radius from the niche and the font personality**, with a one-line reason, and show it in the brand kit for Hadi to approve:
- Serious, clinical, legal, finance, trades with a hard edge: small radius (2 to 6 px), or sharp.
- Premium, calm, editorial (serif fonts): medium-small (6 to 10 px), subtle.
- Friendly local services (cleaning, dental, family, home services): medium (10 to 16 px).
- Playful, rounded or handwritten-feel fonts, kids, food, pets, wellness-fun: large radius (16 to 28 px) and pill buttons.
Match the font: round, soft letters pair with round corners; sharp, condensed or high-contrast serifs pair with tighter corners. Write the radius scale and the font pair into `BRAND-KIT.md` and `DESIGN.md`; the phase 8 slop check verifies it.

## Local business must-haves (every local site)
These come from the AI Web Agency lessons and Hadi's rules. `site-qa` and `launch-site` check each one (the 2-day rough-copy deadline is an internal dashboard item for Hadi, never in the contract).
1. **Same name, address and phone everywhere** (NAP): site, footer, schema, Google Business Profile, every listing. Confirm with the client before building.
2. **One page per service and one page per city** served, each with a keyword H1 (e.g. "brake repair in Idaho Falls"). Each city page is genuinely local, never copied text with the city swapped.
3. **Real reviews only.** Never invent reviews, ratings, awards or credentials.
4. **Click to call** on every page, plus text or WhatsApp where the client uses it.
5. **A clear confirmation on the form itself after submit** (for example "Thank you, we'll get back to you within a day"). No separate thank-you page needed; the message replaces the form in place. Add a separate page only if the client needs conversion tracking that requires one.
6. **Instant alert to the client on every lead** by the channel the client chose in onboarding: email, text or WhatsApp (sometimes more than one). Tested end to end before launch.
7. **Title tags, meta descriptions and LocalBusiness schema on every page, always, at build time.** The SEO phase later deepens it; it is never skipped here.
