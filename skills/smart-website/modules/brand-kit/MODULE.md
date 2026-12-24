---
name: brand-kit
description: Create a client brand kit (2 or 3 color combos, font pairs, button style, icon style, card and image style, logo placement) as one approval page, recommended by Claude, approved by Hadi first, then by the client. Uses impeccable and taste-skill for depth; never reveals the design reference to the client. Use when the user says brand kit, colors and fonts, color combos, font pairs, style direction, or /smart-website is at phase 3.
---

> **/smart-website contract:** fonts must not come from the banned list in SKILL.md unless the client has a written exception. Hadi approves the kit as a picture; the `BRAND-KIT.md` file is never shown to him. Use `scripts/sheet.mjs` to check a batch of custom icons in one image (`SHEET_COLS`, `SHEET_BG` env options).

> **Smart-website overrides:** the kit is shown to Hadi only, as part of the single style sheet picture in phase 3 (brand kit and style sheet are one page, `private/style-sheet.html`, shown as a screenshot). Skip the client Pastel step. It does not wait for a clone to be approved. Choose the look archetype from `references/looks.json` FIRST (before picking fonts or colours). Icons default to Phosphor for calm/minimal archetypes; brand-led and loud archetypes (`electric-loud`, `bright-playful`, `industrial-bold`) may use custom illustrated icon sets checked with `scripts/sheet.mjs`. It also seeds `DESIGN.md` (tokens with at least 3 `--s-<name>` surfaces + `default-surface:`, typography, radius pair `--radius-surface` and `--radius-control`, button and surface rules) before phase 6.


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

## Archetype-based presets (pick the archetype from `references/looks.json` first)

Never reuse the previous project's fonts and palette unless the client explicitly asked for a sibling site (`private/LOOK.json` `"sameFamily": true` with Hadi's recorded card + quote). Every preset below uses real Fontsource fonts that are NOT on the SKILL.md banned list (`Inter, Geist, Poppins, Space Grotesk, Plus Jakarta Sans, Manrope, DM Sans, Outfit, Sora, Instrument Serif`). Saira, Barlow Condensed, Oswald, Bitter, Fredoka, Bricolage Grotesque, Archivo, and JetBrains Mono are all allowed out of the box.

| Archetype (`tone`) | Trades it fits | Surface combo (3+ `--s-<name>` + `default-surface:`) | Font pairs (display + body, Fontsource) | Hero & imagery |
| --- | --- | --- | --- | --- |
| **clinical-calm** (`calm`) | chiropractor, clinic, physio, dental, medical | `--s-page` pale cool tint (`default`), `--s-paper` crisp white, `--s-deep` deep teal, `--s-tint` soft teal, coral CTA only (legacy `--s-dark/light/tint/band/image` also accepted) | Newsreader + Work Sans · Fraunces + Public Sans · Source Serif 4 + IBM Plex Sans | split or full-bleed real treatment-room photo; Phosphor icons |
| **editorial-warm** (`calm`) | architecture, law, interior design, boutique hotel, bakery | `--s-paper` warm cream (`default`), `--s-stone` warm sand, `--s-espresso` deep charcoal/espresso, terracotta/ochre/burgundy accent | Fraunces + Source Sans 3 · Playfair Display + Nunito Sans · Cormorant Garamond + Work Sans | split or asymmetric editorial photo; Phosphor icons |
| **industrial-bold** (`loud`) | roofing, builders, plumbers, HVAC, paving, concrete | `--s-steel` bright raw grey (`default`), `--s-charcoal` heavy slate-black, `--s-hazard` safety amber/orange, crisp white/ink contrast | Barlow Condensed + Public Sans · Oswald + Work Sans · Saira Condensed + Source Sans 3 | full-bleed jobsite photo or type-only; bold icons + phone trigger |
| **electric-loud** (`loud`) | electrician, solar, EV charger, pest control, locksmith, towing, junk removal | `--s-purple` deep brand purple, `--s-orange` punchy brand orange, `--s-teal` electric teal, `--s-paper` crisp light break (`default` or primary brand surface) | Saira + Barlow · Saira Condensed + Nunito Sans · Teko + Work Sans | full-bleed illustration hero (e.g. mountain/scene art), mascot logo, consistent custom illustrated icons (`sheet.mjs`) |
| **rustic-craft** (`calm`) | carpentry, joinery, landscaping, coffee roaster, butcher, masonry | `--s-linen` warm parchment (`default`), `--s-kraft` earthy tan, `--s-pine` deep timber/forest, rust or copper accent | Bitter + Source Sans 3 · Zilla Slab + Karla · Arvo + Public Sans | full-bleed craft photo or split; warm tactile borders |
| **modern-minimal** (`calm`) | accounting, SaaS, B2B agency, engineering, IT support, coworking | `--s-white` stark white (`default`), `--s-mist` cool neutral grey, `--s-ink` pure charcoal-black, cobalt or vermilion accent | Bricolage Grotesque + IBM Plex Sans · Archivo + Work Sans · Syne + Public Sans | type-only or asymmetric grid; Phosphor icons, radius 0 |
| **bright-playful** (`loud`) | pet grooming, vet, kids dentist, daycare, cleaning, moving, tutoring | `--s-cream` sunny warm cream (`default`), `--s-sun` bright yellow/coral block, `--s-sky` saturated sky/cobalt, pill buttons | Fredoka + Nunito Sans · Baloo 2 + Karla · Quicksand + Work Sans | full-bleed illustration or split; mascot + custom illustrated icons |
| **luxury-dark** (`calm`) | cosmetic clinic, medspa, jeweller, fine dining, luxury detailing, chauffeur | `--s-obsidian` near-black (`default`), `--s-charcoal` stepped dark slate, `--s-ivory` crisp editorial break, champagne/gold accent | Cormorant Garamond + IBM Plex Sans · Bodoni Moda + Work Sans · Playfair Display + Karla | full-bleed moody photo or centered-type; hairline borders |
| **precision-mono** (`calm`) | auto tuning, cybersecurity, diagnostics, smart home, surveying, watchmaker | `--s-graphite` dark technical grey (`default`), `--s-panel` lifted dark grey, `--s-paper` crisp spec-sheet white, cyan or lime accent | JetBrains Mono + Public Sans · IBM Plex Mono + Work Sans · Space Mono + Source Sans 3 | type-only or asymmetric; exposed grid lines, tabular figures |

**Client font exceptions:** if a client brings their own licensed or brand-mandated font that appears on the SKILL.md banned list (for example Dr Ranen Rambrij: Instrument Serif + DM Sans), write the exception in `CONTEXT.md` and `DESIGN.md` (and optionally `allowFonts` in `private/LOOK.json`). `lint-tokens.mjs`, `state.mjs`, and `audit-page.mjs --allow` all read and honour that written exception.

## Gotchas
- Numbers, buttons and nav slipping into a browser default font. Name the font for every element type in BRAND-KIT.md.
- White-background PNG logos clashing with dark headers. Ask for SVG or transparent PNG.
