# Base templates with content slots (the "1 hour" method)

Why: fast sites that still look premium do not invent layouts each time. They fill a proven base. Hadi's GHL "Custom Values" idea, in code: the base has named slots, the content JSON fills them, and the layout never changes. The premium look comes from fonts, radius, colour and spacing chosen once, not from AI inventing sections. AI-slop comes from the model improvising layout, so removing improvisation removes slop.

## What a base template is
- A finished Next.js static-export site (hero, services grid, proof, about, FAQ, CTA, footer, 404) that already passes the Floor checks in `scoring-rubric.md`.
- Every text, image, link, colour, font and section toggle is a named slot in `content/site.json` and `content/<slug>.json`. Components contain no business words.
- One tokens file: 2 fonts, 1 radius, colour roles, spacing scale. Swapping tokens must change the whole feel without touching components.

## Slot rules
- Slot names are fixed and documented in the template's `SLOTS.md` (example: `hero.headline`, `hero.sub`, `hero.cta.label`, `hero.cta.href`, `services[].title`, `proof.rating`, `contact.whatsapp`).
- Each slot has a type and limits (headline max 8 words, sub max 22 words, image ratio 4:5). The fill step validates against them, so copy cannot overflow or break the layout.
- A section can be turned off, never reordered by AI. Reordering is a deliberate template variant.

## Fill flow (target: about 1 hour)
1. Facts and research (phase 2) fill `docs/onboarding.json`.
2. Content step writes `content/*.json` against `SLOTS.md`; schema check must pass.
3. Brand step sets the token file (fonts, radius, colour). Pick from the template's tested font and colour pairs first.
4. Real photos and logo drop into the assets folder by slot name.
5. Build, then the usual audit, finish and contact test. Only the tokens, copy and photos change, so the loop is short.

## Keeping it premium and not templated-looking
- Distinctive fonts, one radius, a restrained palette, generous spacing, real photography. Change at least the fonts, radius and one signature element per client so two sites never look alike.
- Add one "memorable idea" per client (a hero treatment, a motion, a layout twist) as a variant, never by editing the base.
- No generic stock, no three-identical-cards default: the base cards need different sizes or an editorial rhythm.

## Making a new base
After a site passes phase 9 with a score of 8 or more, export it with the checklist in `stack-and-state.md`: replace words with slots, write `SLOTS.md`, add two token presets, store screenshots. A base that has not passed the audit is not a base.
