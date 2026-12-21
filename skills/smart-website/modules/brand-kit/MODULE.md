---
name: brand-kit
description: Create a client brand kit (2 or 3 color combos, font pairs, button style, icon style, card and image style, logo placement) as one approval page, recommended by Claude, approved by Hadi first, then by the client. Uses impeccable and taste-skill for depth; never reveals the design reference to the client. Use when the user says brand kit, colors and fonts, color combos, font pairs, style direction, or /smart-website is at phase 3.
---

> **/smart-website contract:** fonts must not come from the banned list in SKILL.md unless the client has a written exception. Hadi approves the kit as a picture; the `BRAND-KIT.md` file is never shown to him. Use `scripts/sheet.mjs` to check a batch of custom icons in one image (`SHEET_COLS`, `SHEET_BG` env options).

> **Smart-website overrides:** the kit is shown to Hadi only, as part of the single style sheet picture in phase 5 (brand kit and style sheet are one page, `private/style-sheet.html`, shown as a screenshot). Skip the client Pastel step. It does not wait for a clone to be approved. Icons are Phosphor (no custom per-service icon sets). It also seeds `DESIGN.md` (tokens, typography, radius pair `--radius-surface` and `--radius-control`, button and surface rules) before phase 6.


# Brand Kit

The one design decision the client signs. Everything after it is built inside it.

## Inputs
`docs/onboarding.json` (existing colors, logo, likes and dislikes, competitors), `SITEMAP.json`, real logo files, and Hadi's private reference (used only to steer choices, never shown or named to the client).

## Brand kit visuals come from ChatGPT images (Hadi's rule, 2026-12-20)
The brand kit's visuals (mood board, icon set, image direction, sample photos, texture and hero imagery) are generated with ChatGPT images through the council hand-off to Codex on Hadi's PC. Write the prompts with `media-gen`, send them in one batch, and have Claude check every output for brand fit, consistency (same style across the set) and no text errors before it goes on the kit page. The HTML kit page (colours, type, buttons) is still built by us; the generated images fill it. This stage starts only after Hadi has approved the clone.

## Two ways to make a brand kit

**A. Reference-led (default when Hadi gave a reference).** Do NOT invent new type, buttons or layout. The brand kit is the reference's style with the client's colors:
- Fonts, button shape, icon style, card style and "feel" are taken from the reference as they are (identify the fonts from the image; see `reference-clone` step 4). Show them in the kit as "kept from the style".
- Colors come from the client's brand (onboarding). Map them role by role to the reference's color logic.
- Each project can mark fonts, buttons or icons as "change for this project". Default is keep.
- Show ONE kit page (not three competing directions): the reference's style, in the client's colors, with the real section look (hero, service card with custom icon, buttons, marquee, review card). An optional second palette is fine, but the style stays the same.
- Custom icon set: one branded icon per service, same drawing style as the reference. Created with Codex through council, vectorized to SVG.

**B. Open brief (no reference).** Use the steps below to propose 2 or 3 directions.

Never show the reference to the client even in mode A. The kit page shows our design, not where it came from.

## Steps
1. **Start from what the client has.** Real logo colors and existing fonts are the base, not suggestions to override. Check the logo file against light and dark headers now.
2. **Recommend, don't pick from a fixed list.** Use the presets below as a starting library, but build combos that fit this client and Hadi's reference. Be creative.
   - Use the design guidance already produced in phase 3 (`PRODUCT.md`, `private/SHAPE-site.md`) to propose palettes with roles: background, surface, text, accent/CTA, border, plus success and error. Every text and button pair must pass WCAG AA contrast.
   - Use `taste-skill:design-taste-frontend` for art direction and `taste-skill:taste-style-*` for the matching world (photographic, type-led, etc.).
   - Ask Codex through the council skill (Ask level, blind, one call) for its own brand-kit direction from the same inputs, without the private reference. Keep the best ideas from both.
   - Check every direction against `references/premium-standards.md` (in the smart-website skill).
3. **Make 2 or 3 directions.** Each one has: a color combo with roles and hex values; a font pair (heading and body, from Fontsource (self-hosted) or the client licensed fonts, none from the banned list in SKILL.md unless a written client exception exists; if the reference uses a banned font, use the closest non-banned Fontsource equivalent); a button set (primary, secondary, ghost: radius, padding, weight, hover); an icon style (line or solid, stroke width, Phosphor by default, matching the build stack); a card style; an image direction (photo mood, crop, treatment); and a one-line personality.
4. **Build `brand-kit.html`:** one page, one column per direction, live-rendered buttons, a sample hero headline in the real font, swatches with hex, icon row, card sample. No mention of the reference site or its brand.
5. **Hadi first.** Show him the page and your recommendation with a one-line reason. Change it until he approves. Nothing goes to the client before that.
6. **Client approval.** Send the page (Pastel canvas or a preview link) with: "Pick the direction you like most. Tell us anything you'd change." One round of brand-kit tweaks is included.
7. **Lock.** Write the chosen direction to `BRAND-KIT.md` and hand the direction to the phase 3 document step (`DESIGN.md` is owned there; never write it here). Log approval in `WORKFLOW.md`.

## Starter presets (a library, not a cage)
Color combos: Clinical calm (off-white, deep teal, warm coral CTA) · Trust navy (white, navy, sky, amber CTA) · Earth premium (stone, olive, cream, terracotta) · Bold dark (near-black, white, one neon accent) · Warm local (cream, brick red, charcoal) · Fresh green (white, forest, lime CTA).
Font pairs (none from the banned list in SKILL.md; check the fonts are available on Fontsource): Fraunces + Public Sans · Newsreader + Work Sans · Archivo + Source Serif 4 · Bricolage Grotesque + IBM Plex Sans · DM Serif Display + Karla · Playfair Display + Nunito Sans. A client with a written exception in CONTEXT.md may use their fonts (Dr Ranen Rambrij: Instrument Serif + DM Sans).

## Gotchas
- Numbers, buttons and nav slipping into a browser default font. Name the font for every element type in BRAND-KIT.md.
- White-background PNG logos clashing with dark headers. Ask for SVG or transparent PNG.
