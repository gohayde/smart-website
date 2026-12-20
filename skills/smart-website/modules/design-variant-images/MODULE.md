---
name: design-variant-images
description: >-
  Generate isolated visual design image variants for a website section, usually a hero, using four lanes: raw GPT image generation, impeccable shape-style image, image-to-code-style image, and imagegen-frontend-web-style image. Use when the user wants design variety, multiple image concepts, inspiration-led hero tests, visual lanes before coding, or a comparison sheet of design directions. This skill is image-only and must not create implementation code.
---

# Design Variant Images

> **Where this fits:** part of the GoHayde `client-website-workflow`. Phase 5 (design mocks) alternative: use it when Hadi wants several visual directions for a section before `design-mocks` commits to full pages.

Create multiple isolated design image variants before committing to one design direction. Use this for inspiration-led website section testing, especially hero sections for client website previews.

## Hard Rules

- Generate images only. Do not create implementation code, prototypes, app files, components, package files, or route files.
- Keep every lane isolated in its own folder.
- Use the same core brief, approved colors, approved fonts, target section, must-have elements, truthfulness rules, and inspiration image(s) across all lanes.
- Let each lane differ by design method and emphasis, not by business facts.
- Do not let one lane borrow final design decisions from another lane unless the user explicitly asks for a combined/final image after the lane test.
- Do not pick a final winner automatically. Compare and ask the user what to approve, mix, or regenerate.
- Preserve original generated images. If copying them into the output folder, leave the originals in place.

## Required Inputs

Before generating, collect or infer:

- `businessName`
- `niche`
- `locationOrServiceArea`
- `websiteGoal`
- `targetSection` such as hero, fleet categories, service section, CTA, or FAQ. Default to hero only when the user does not specify.
- `approvedColors`
- `approvedFonts`
- `mustHaveElements`
- `doNotInventRules`
- `inspirationImagePaths`
- `outputFolder`

If this is a client website project with existing docs, read the project source-of-truth files first, such as `AGENTS.md`, `CONTEXT.md`, and relevant files under `docs/`. Reuse anything already found there without re-asking.

For whatever remains missing after that check, use the `AskUserQuestion` tool (not plain text) to collect it, one question at a time, with concrete options where the answer is a small set of choices:

- `targetSection` — offer options like Hero, Fleet/services showcase, CTA, FAQ, with Hero as the recommended default.
- `approvedColors` / `approvedFonts` — if `DESIGN.md` exists, confirm it rather than re-ask; otherwise ask directly.
- `inspirationImagePaths` — ask whether the user has reference images/screenshots to attach, or wants to proceed without.
- `mustHaveElements` / `doNotInventRules` — ask directly if not already recorded in project docs.
- `outputFolder` — recommend a default (e.g. `docs/design-variants/<section>/`) and ask for confirmation or an override.

## Default Output Structure

Create this structure under the requested output folder:

```text
<outputFolder>/
├── 01-raw-gpt-image/
│   ├── hero-design.png or <section>-design.png
│   ├── inspiration-reference.png
│   └── NOTES.md
├── 02-impeccable-shape-image/
│   ├── hero-design.png or <section>-design.png
│   ├── inspiration-reference.png
│   └── NOTES.md
├── 03-image-to-code-image/
│   ├── hero-design.png or <section>-design.png
│   ├── inspiration-reference.png
│   └── NOTES.md
├── 04-imagegen-frontend-web/
│   ├── hero-design.png or <section>-design.png
│   ├── inspiration-reference.png
│   └── NOTES.md
├── LABELED-DESIGN-COMPARISON.png
└── COMPARISON.md
```

Use `hero-design.png` when the target section is hero. For other sections, use a clear section name such as `fleet-categories-design.png`.

Creating this folder structure and the skeleton `NOTES.md`/`COMPARISON.md` files is mechanical — run this once the required inputs are confirmed, before starting Lane 1:

```bash
node <skill-base-dir>/scripts/scaffold-lanes.mjs --out <outputFolder> --section <targetSection>
```

This creates all four lane folders with a pre-filled `NOTES.md` skeleton (method, prompt, what's being tested, strengths, tradeoffs, risks, future-reference verdict — headers only, content still comes from the model per lane) and a `COMPARISON.md` skeleton with the fixed 8-criterion table already laid out. It does not generate any images or write any prompt content — only the folder/file skeleton.

## Lane Workflow

Run the lanes separately and keep prompts independent.

### Lane 1: Raw GPT Image

Use normal image generation only. Do not invoke any design skill framing beyond the shared brief.

Prompt emphasis:

- Direct visual interpretation of the brief.
- Clear section purpose.
- Inspiration used as layout mood only.
- No extra methodology language.

### Lane 2: Impeccable Shape Image

Use `impeccable shape` as the design-planning lens, but image-only.

Important:

- Do not run `impeccable craft` because craft moves into build/code.
- Do not create or update `PRODUCT.md`, `DESIGN.md`, app files, or final project docs unless the user separately asks.
- Shape the visual probe through purpose, audience, conversion hierarchy, restraint, typography, color strategy, and anti-generic checks.

Prompt emphasis:

- Premium design discipline.
- Cleaner hierarchy.
- Simpler header and conversion focus.
- Avoid AI-looking clutter, fake stats, and generic template moves.

### Lane 3: Image-To-Code Image

Use the `image-to-code` skill as an image-first visual lens only.

Important:

- Generate the visual reference.
- Analyze it in `NOTES.md`.
- Do not code from it during this skill.

Prompt emphasis:

- Highly buildable section image.
- Clear spacing, layout, component structure, and CTA hierarchy.
- Booking/search/forms/widgets should be readable when relevant.

### Lane 4: Imagegen Frontend Web

Use the `imagegen-frontend-web` skill as the art-direction lens.

Prompt emphasis:

- One horizontal image for the requested section.
- Strong frontend composition, premium mood, and visual taste.
- Avoid default left-text/right-image reflex unless it is truly strongest.
- Keep it implementation-friendly and readable.

## Prompt Contract

Every lane prompt must include:

- Business and niche.
- Location/service area if relevant.
- Target section.
- Approved colors and fonts.
- Must-have elements.
- Inspiration image instruction: use as inspiration only; do not copy exactly.
- Truthfulness constraints from `doNotInventRules`.
- Image-only output instruction.

Every lane prompt must avoid:

- Unverified prices.
- Discounts.
- Exact product/fleet/model availability.
- Awards, ratings, customer counts, years in business, or trust claims unless verified.
- Specific operational terms unless confirmed.
- Generic filler copy such as "next-gen", "revolutionize", "transformative", or "elevate".

## Notes Files

Each `NOTES.md` must include:

- Method used.
- The prompt or prompt summary.
- What the lane is trying to test.
- Strengths.
- Tradeoffs.
- Specific truthfulness or production risks.
- Whether it is suitable as a future build reference.

## Comparison

Create `COMPARISON.md` after all lanes complete. Compare lanes on the criteria that fit the section. For a hero, use:

1. Premium feel
2. Fit for niche/location
3. Brand color fit
4. Header simplicity, if a header appears
5. Required composition elements
6. CTA or widget quality
7. Future build practicality
8. Risk of looking generic

Create a labeled image sheet, `LABELED-DESIGN-COMPARISON.png`, showing every lane image with the lane name clearly visible.

## Final Response

Report:

- Where the variants were saved.
- Which lanes were generated.
- That no code was created.
- Where the labeled comparison image is.
- Ask which direction to approve, mix, or regenerate.

Do not choose the winner unless the user asks.
