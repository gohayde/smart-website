# Reusable build prompts

Fill the {braces}. Used by setup-website-project and the layered method.

## 1. Full build prompt (one shot from sitemap + content)
```text
You're an award-winning web designer and front-end developer.
Build a {N}-page website for {business}, {one-line description}, serving {area} since {year}.
Services: {list}. Main goal: get {audience} to {primary conversion}.

Create these pages with these exact routes:
{for each content and legal page in SITEMAP.json: number. Title (/route) with {sections in order}}
Plus a designed not-found page (src/pages/404.astro) that returns HTTP 404.

Structure:
- Shared header and footer in src/components/SiteChrome.astro
- Business details (name, phone, email, address, hours, socials) in src/lib/site-data.ts. No hard-coded details anywhere else.
- A reusable scroll-reveal component in src/components/Motion.astro (respects reduced motion)
- Each section is its own component.
Style: follow DESIGN.md exactly (colors, fonts, spacing, buttons, icons). No other colors or fonts.
Content: use content/<slug>.json for every content and legal page. Do not invent facts.
Forms and contact: use the `lib/contact` adapter selected in SCOPE.md (WhatsApp prefilled, GHL or Digital Home) exactly as defined in `references/stack-and-state.md`; do not call a provider directly from a component. Shared business facts come from `content/site.json` via `src/lib/site-data.ts`.
Forms: every form is one question at a time with a progress bar at the top and an inline thank-you at the end. Button text is a marketing action ("Book your visit"), never the channel name. Sections and layouts come from SECTION-MAP.json.
Contact: phone {phone}, email {email}.
```

## 2. Redesign without breaking anything
Use when restyling a site another tool already built (AI Studio, an older build, a template).
```text
You're an award-winning web designer and front-end developer.
Redesign this site so it looks like a high-end agency built it, following DESIGN.md.

KEEP THESE WORKING, do not rename, move or delete them:
- Every route and page
- The file that sends forms to the CRM, and every form field name
- {anything else: tracking scripts, booking embed, redirects}

Work in layers: structure first, then motion, then interaction, then polish, then performance.
Before changing a layer, list what you will change and what stays. After each layer,
run the build and confirm every route still loads and the form still submits.
```

## 3. Section fix prompt (layered method)
```text
Role: senior front-end developer and designer. Stack: {stack}.
Layer: {structure | motion | interaction | polish | performance}.
Diagnosis: {what is wrong, where, why}.
Change: {exact spec: sizes, timings, breakpoints}.
Constraints: {what must not change}.
Section text (do not rewrite it): {paste}
```
