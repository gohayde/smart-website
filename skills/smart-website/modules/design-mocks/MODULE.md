---
name: design-mocks
description: Generate full-page design mock images (ChatGPT or Codex images via the council handoff) for each key page using the real content JSON and the approved brand kit, styled after Hadi's chosen reference, so the design is approved as a picture before any code. Use when the user says design mocks, mockups, show me the design first, image of the website, or /smart-website is at phase 5.
---

> **/smart-website contract:** needs `SITEMAP.json`, `content/<slug>.json` and `BRAND-KIT.md` first. Use the client's real photos and logo as ground truth in the image prompts when they exist. Mock one page per distinct layout. If the council seat is down, build the mock as static HTML screenshots and tell Hadi. Show Hadi pictures only.

> **Smart-website overrides:** mock Home, one service page, About and Contact (one per distinct layout). In the reference lane make 1 Home mock plus 1 service mock only where content diverges from the reference; in the from-scratch lane make 2 variants per page. Mocks are desktop; for a desktop-only reference also show representative phone compositions (390) for Home and one service page in the same approval. The approved mocks lock the section-to-component mapping (section id, variant, mobile behaviour) written into `WORKFLOW.md`.


# Design Mocks

See the site before building it. Cheap to change a picture, expensive to change code.

## Inputs
`content/<slug>.json` (website-pass output), `BRAND-KIT.md`, the reference image(s) in `private/reference/`, real photos and logo.

## Steps
1. **Pick pages:** Home always; one service page; Contact if it has a special layout. Other pages reuse these patterns.
2. **Write one prompt file per page** in `mocks/prompts/<slug>.md` (follow `media-gen`'s prompt format). Each prompt includes: "Use the attached reference only for layout, spacing, type scale and composition. Do not copy its brand, text, logo or photos."; the exact brand colors (hex with roles) and font names; every section in order with its real headline, subhead and CTA text from the content JSON; image subjects for this client; canvas 1440 px wide, full page, desktop.
3. **Generate** with Codex or ChatGPT images through the council skill hand-off on Hadi's PC (Codex lives there). Two variants per page. Save to `mocks/<slug>-a.png`, `mocks/<slug>-b.png`.
4. **Check** each mock: real text spelled right (image models garble text, so judge layout, not lettering), brand colors and fonts used, no reference branding, sections in sitemap order.
5. **Hadi picks** a variant per page or asks for changes. Log in `WORKFLOW.md`.
6. The approved mock becomes a second reference for `reference-clone`: the original reference gives exact style, the mock gives this client's layout and content fit.
