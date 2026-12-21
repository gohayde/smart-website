---
name: reference-clone
description: Clone a reference design image (Pinterest, Dribbble, Behance, Canva template JPEGs, a screenshot) near-exactly as a locked style system, by measuring the image instead of guessing, building section by section, and diffing the build against the reference in a loop until it matches. Optional rival build by Gemini or Codex through the council skill. Replaces Google Stitch. Use when the user says reference clone, clone this design, clone this image, copy this layout exactly, or when /smart-website reaches phase 6. For a live website URL use feel-creation instead.
---

> **/smart-website contract:** default use is **measure and lock the style shell** (palette roles, grid, type scale, spacing, radius) from the reference, then build in the client brand. Use `scripts/sbs.mjs` for side-by-side section crops (`SBS_WIDTH=820` for other widths). `diff.mjs` is for regression checks and for the explicit "pixel clone" lane only. The old rule "clone exactly in original colors first, then re-brand" applies only when Hadi says "clone this exactly"; otherwise it conflicts with `/smart-website` phase 6 and is skipped. `measure.mjs` measures palette and background bands only; sizes and type scale come from the Playwright computed-style check in `scripts/audit-page.mjs` or from reading the reference.

> **Two modes. Mode 1 (default in /smart-website): MEASURE ONLY.** Do steps 1 to 3 (prepare, `measure.mjs`, measure type and spacing by eye), record composition, grid, type proportions, spacing and motion in `private/reference/BREAKDOWN.md`, and build the branded site once in original code (Phosphor icons, client tokens). Use `sbs.mjs` for comparison; use `diff.mjs` only for approved geometry and regressions. **Mode 2 (only when Hadi says "exact pixel clone"):** the full clone-first, diff loop and rival-hero steps below, then re-brand. In Mode 1 ignore: "Hadi approves the clone before re-brand", "clone first in reference colours", and the rival Gemini build.


# Reference Clone

Turn one reference image into a coded style shell that matches it closely, then lock its tokens so the style never drifts. Content comes later (website-pass JSON), so the shell keeps the reference's placeholder text until the swap.

## Who builds the clone: Gemini first, Claude verifies (Hadi's rule, 2026-12-20)

The clone is **always built by Gemini** through the council hand-off (Google Antigravity `agy` on Hadi's PC), in its own folder, from `clone/reference.*` and `clone/tokens.json`. Claude does not write the first version.
1. Hand-off to Gemini with the exact reference, tokens, the font shortlist and the rule "match the reference exactly, same layout, fonts, spacing, button and icon style, reference colours, placeholder text kept". Always use **Gemini 4 Neon** (`gemini-4-neon`, thinking level high) for cloning and design work (Hadi's rule, 2026-12-20; it is Google's top model for design and UI in Dec 2026). If `agy` does not offer it, say so to Hadi and use Gemini 4 Carbon, then Gemini Helium. Use thinking level High for build loops like the clone (XHigh is much slower each round) and XHigh for one-off thinking jobs (design ideas, brand kits, research). Avoid the "Orchestrator" variants (they use a lot of quota). Re-check the best model when a new Gemini version ships.
2. Claude checks every file Gemini made before it lands, then runs `scripts/diff.mjs`.
3. Claude sends the diff (`compare.png` and worst strips) back to Gemini with specific fixes. Loop until the match is exact: target 95% or better and no visible layout difference by eye, max 5 loops. Claude may make small final fixes by hand only after Gemini's last loop.
4. Hadi approves the clone before any re-brand starts (every stage needs his yes).

## Method: clone first, then re-brand, then swap content

> **The clone code is the context (locked 2026-12-20).** The approved clone carries forward as code: its section layouts, components, tokens and motion. Pages are built from it by mapping each content block to the best-fitting clone section, adjusting counts and copy, deleting unused sections and making new sections only as variants of existing ones. Never keep the clone's content, and never rebuild in a new layout. See the ground rule in `client-website-workflow`.

Hadi's order, locked 2026-12-20:

1. **Clone the reference exactly** in its own colors, fonts, layout, button shape and icon style. Prove it with the diff loop. This is the "style shell".
2. **Re-brand.** Change only what the project's brand kit says to change. Colors always change (they come from the client's brand). Fonts, button style, icon style and layout are **kept from the reference by default**; the brand kit can mark any of them as "change for this project" (for example a different font pair on a later client using the same layout).
3. **Build every sitemap page from the clone code:** one section per content JSON block, using the best-fitting clone section, real item counts, unused clone sections deleted, new sections only as variants of clone sections.
4. **Swap the content** (website-pass JSON), then swap images and custom icons (Codex through council).

The style stays as one reusable "style shell". A later client can reuse the same shell with other colors or fonts, so build colors and fonts as tokens (CSS variables / `DESIGN.md`) from the start, and never hard-code a reference hex in a component.

**Re-brand step in practice:**
- Map every reference color to a role (bg, surface, text, accent, band, border) using `clone/tokens.json`, then write a second file `clone/brand-map.json`: role to the client's hex. Rebuild the tokens from that map. Pick the client color for each role by job (the reference's lime accent becomes the client's CTA color, its dark green band becomes the client's deep color).
- Check contrast again after the swap (every text and button pair AA). A lime button with dark text becomes e.g. turquoise with navy text; check it.
- Photos and illustrations tinted in the reference's hue (a green wash over a hero photo) get regenerated or re-toned in the client's hue. Do not recolor photos by hue-shifting pixels; it leaves ugly patches. Regenerate through Codex.
- Custom icons: the reference has one custom icon per service. Make a matching custom branded icon set per client service (same stroke weight, same circle frame, same drawing style) with Codex through council, then trace or vectorize to SVG. Never reuse the reference's icons.
- Re-run `diff.mjs` after re-brand only to check layout did not move; the color score is expected to drop.

Stitch guesses colors and spacing, so its first pass is always off. This skill measures, builds, then proves the match with a pixel diff.

## Inputs

- The reference image(s). Best: full page, 1440 px wide or wider, no popups or browser chrome. Crop out anything that is not the design (taskbars, snipping tool popups) before measuring: they pollute the palette and the diff.
- The project root, and the approved brand kit (`BRAND-KIT.md` from `brand-kit`) if one exists.
- Hadi chooses the reference. Never show it to the client and never mention it in client-facing files.


## Precedence inside client-website-workflow

The clone itself is exact: reference colors, fonts, buttons, icon style, diffed against the reference. The re-brand step then applies `BRAND-KIT.md`: client colors always, and any font, button or icon change the kit marks. `SITEMAP.json` decides which pages and sections exist; the approved mocks only guide sections the reference does not have. Never re-brand by guessing: every new value comes from `BRAND-KIT.md` via `clone/brand-map.json`.

## What we copy and what we never copy

Copy: layout, grid, spacing rhythm, type scale, color logic (which role sits where), button and card shapes, section order as a starting point.
Never copy: logos, brand names, copy, photos, illustrations or icons that belong to someone else. Images are regenerated for the client (step 7).

## Steps

> Updated rules (2026-12-20): keep reference images and diff output in `private/` (gitignored). `measure.mjs` writes sampled colours to `clone/measurements.json` (not exact); copy reviewed values into `clone/tokens.json`. `diff.mjs` is for full pages at the reference width against a full-page reference; judge single sections by eye with `sbs.mjs`, and if the height check fails the score is not valid. Rival hero build only for premium work or when a valid full-page score stays under 90 percent after 3 rounds. Write `DESIGN.md` from `clone/tokens.json` and `clone/brand-map.json`; commit only tokens, brand-map and the score summary, never the reference images.

1. **Prepare.** Save the cleaned reference to `private/reference.png` (gitignored; paths below say `clone/reference.png` for short, use the private path) (one file per page or per section if the reference is a set of JPEGs). Note the reference width.
2. **Measure.** Run:
   `node <skill-dir>/scripts/measure.mjs clone/reference.png --out clone/measurements.json` (sampled colors, not exact; rerunning overwrites this file only). Copy reviewed values into `clone/tokens.json`.
   It prints the exact palette read from pixels, a first guess at roles (background, surface, text, accent) and horizontal bands where the background changes (rough section heights). Check the roles by eye. JPEG noise can add near-duplicate shades: merge them.
3. **Measure type and spacing by eye from the image, in pixels at reference width:** headline cap height and line height, body size, label tracking, container width and side padding, grid columns and gutters, section padding, button height and radius, border widths. Write them into `clone/tokens.json` under `type`, `space`, `shape`.
4. **Match fonts.** Shortlist 3 to 5 Google Fonts from the letter shapes (x-height, terminals, width, weight). Render the reference headline text in each at the measured size in a scratch HTML file and run the diff on just that crop. Keep the closest. Never Inter unless the reference is clearly Inter.
5. **Build one section at a time** as its own component, using only tokens from `clone/tokens.json` (no guessed hex values, no "close enough" shades). Static first, no animation during the diff loop.
6. **Diff loop, max 3 rounds per section:**
   `node <skill-dir>/scripts/diff.mjs clone/reference.png http://localhost:3000 --out private/clone/round-1 --width <reference width>`
   Open `compare.png` (reference | build | red mismatch map) and read `report.json`. Fix in this order: section heights (if `buildToReferenceHeight` is off by more than 5%, nothing else matters yet), then layout and alignment, then type size and weight, then color. Until `diff.mjs` supports section crops, diff full pages only, at the reference width, against a full-page reference. Judge a single section from `compare.png` by eye, not by the number. If the height check fails, the score is not valid; treat it as unknown, not as under 90%. Stop when the score is 90% or higher, or after 3 rounds; then list what still differs and why (usually placeholder text or photos).
7. **Images.** Never ship the reference's photos. Write image prompts with `media-gen` that keep the framing, light, crop and mood but show the client's real business, and hand them to Codex through the council skill (or ChatGPT images). Use real client photos when they exist.
8. **Rival build (hero only; premium packages, or when a valid full-page score stays under 90% after 3 rounds).** Use the council skill's hand-off level: "have Gemini make its own version of this section from clone/reference.png and clone/tokens.json, in its own folder". Gemini runs through Google Antigravity (`agy`) on Hadi's Windows PC; Codex works too. Compare the two heroes by eye against the reference at the same viewport (no section scores). Keep the better one, or merge the better parts. Claude checks every file the guest made before it lands.
9. **Responsive.** References are usually desktop only. Derive tablet (768) and phone (390) layouts from the same tokens. Check them in Chrome at real sizes.
10. **Re-brand and lock the style system** (see Method above). Re-brand first, then lock. Write `clone/design-input.md` (NOT `DESIGN.md`; that file is owned by the phase 3 document step in `SKILL.md`) from `clone/tokens.json` and `clone/brand-map.json`: colors with roles, fonts with sizes, spacing scale, radii, borders, shadows, button, card and icon rules. From now on every color and font in code must come from `DESIGN.md`. Commit `clone/tokens.json`, `clone/brand-map.json` and the final score summary only. Keep the reference images and compare PNGs in `private/`, out of Git and out of the deployed site.

## Gate

Show Hadi the final `compare.png` and the score per section. Ask: "Is this clone close enough to lock as the style system?" Do not start the content swap until he says yes.

## Gotchas

- Screenshots with overlays (popups, cursors, taskbars) give fake colors and fake mismatches. Crop first.
- A reference scaled down from 1440 to 1300 px still works: pass `--width` with the real design width if known, the diff scales the build to the reference.
- The score punishes different text even when the style is perfect. Judge layout, rhythm and color from `compare.png`, not only the number.
- Do not chase 100%. Past 90%, effort goes into motion, responsive and real images instead.
