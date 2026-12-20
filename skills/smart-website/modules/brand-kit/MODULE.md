---
name: brand-kit
description: Create a client brand kit (2 or 3 color combos, font pairs, button style, icon style, card and image style, logo placement) as one approval page, recommended by Claude, approved by Hadi first, then by the client. Uses impeccable and taste-skill for depth; never reveals the design reference to the client. Use when the user says brand kit, colors and fonts, color combos, font pairs, style direction, or client-website-workflow is at phase 3.
---

# Brand Kit

The one design decision the client signs. Everything after it is built inside it.

## Inputs
`docs/onboarding.json` (existing colors, logo, likes and dislikes, competitors), `SITEMAP.json`, real logo files, and Hadi's private reference (used only to steer choices, never shown or named to the client).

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
   - Run `impeccable` (its shape and colorize guidance) to propose palettes with roles: background, surface, text, accent/CTA, border, plus success and error. Every text and button pair must pass WCAG AA contrast.
   - Use `taste-skill:design-taste-frontend` for art direction and `taste-skill:taste-style-*` for the matching world (photographic, type-led, etc.).
   - Ask Codex through the council skill (Ask level, blind, one call) for its own brand-kit direction from the same inputs, without the private reference. Keep the best ideas from both.
   - Check every direction against `client-website-workflow/references/premium-standards.md`.
3. **Make 2 or 3 directions.** Each one has: a color combo with roles and hex values; a font pair (heading and body, from Google Fonts or the client's licensed fonts, never Inter unless asked); a button set (primary, secondary, ghost: radius, padding, weight, hover); an icon style (line or solid, stroke width, Phosphor by default, matching the build stack); a card style; an image direction (photo mood, crop, treatment); and a one-line personality.
4. **Build `brand-kit.html`:** one page, one column per direction, live-rendered buttons, a sample hero headline in the real font, swatches with hex, icon row, card sample. No mention of the reference site or its brand.
5. **Hadi first.** Show him the page and your recommendation with a one-line reason. Change it until he approves. Nothing goes to the client before that.
6. **Client approval.** Send the page (Pastel canvas or a preview link) with: "Pick the direction you like most. Tell us anything you'd change." One round of brand-kit tweaks is included.
7. **Lock.** Write the chosen direction to `BRAND-KIT.md` and seed `DESIGN.md` (via `impeccable init` if not done). Log approval in `WORKFLOW.md`.

## Starter presets (a library, not a cage)
Color combos: Clinical calm (off-white, deep teal, warm coral CTA) · Trust navy (white, navy, sky, amber CTA) · Earth premium (stone, olive, cream, terracotta) · Bold dark (near-black, white, one neon accent) · Warm local (cream, brick red, charcoal) · Fresh green (white, forest, lime CTA).
Font pairs: Fraunces + Manrope · Instrument Serif + Geist · Space Grotesk + IBM Plex Sans · Archivo Black + Archivo · DM Serif Display + DM Sans · Sora + Source Sans 3.

## Gotchas
- Numbers, buttons and nav slipping into a browser default font. Name the font for every element type in BRAND-KIT.md.
- White-background PNG logos clashing with dark headers. Ask for SVG or transparent PNG.
