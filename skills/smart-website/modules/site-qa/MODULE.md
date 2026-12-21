---
name: site-qa
description: One full internal QA pass on a built website before any client sees it - a plain checklist of build, design, stress, Chrome, performance and accessibility checks, Chrome checks on desktop and phone, form tests, and a Codex fresh-eyes review through council. Writes qa/QA-REPORT.md with a pass or fail verdict. Use when the user says site QA, QA this site, check everything, is it ready for the client, verify the site, or /smart-website is at phase 7.
---

> **/smart-website contract:** this module is a plain checklist for phase 8. It does NOT call any sub-skill. The order of `/impeccable polish`, `harden`, `clarify`, the one checker and the council pass, and their receipts, live only in `SKILL.md` phase 8. Run these checks on the exact build Hadi approved, record the build version, and re-run only the affected checks after a fix. Lighthouse mobile is measured here (Home and one inner page) and reused by the handoff.

# Site QA (checklist)

Nothing goes to the client until this passes. Fix requirement-level findings before moving on.

## 1. Build and load
`npm run build` passes with no errors. Start the site. Every page in `SITEMAP.json` loads with no console errors and no broken links (crawl internal links).

## 2. Design checks (the output of the phase 8 sub-skill steps is read here, not re-run)
Score every page against the premium checklist and the five first-impression tests in `references/premium-standards.md`: nothing generic or AI-looking (default gradients, emoji icons, identical card grids, filler copy); tokens used vs `DESIGN.md` (no stray hex values or fonts, `scripts/lint-tokens.mjs`); spacing scale and type scale; one button shape (`scripts/check-buttons.mjs`); rhythm (`scripts/check-rhythm.mjs`).

## 3. Stress tests
- Forms: empty submit, very long text (20,000 characters), Arabic and emoji, invalid email and phone, double submit, slow network. Error messages are clear; nothing breaks the layout.
- Layout: long names and headlines do not overflow; no sideways scroll at 320, 390, 768, 1024, 1440 px.
- Missing images and slow fonts degrade cleanly.

## 4. Chrome checks (Claude in Chrome)
Desktop 1440 and phone 390 for every page: hero, nav and mobile menu, CTAs (tel:, WhatsApp, booking), forms, footer. Screenshot each into `qa/screens/`.

## 5. Performance, accessibility, SEO basics
Lighthouse (mobile) on Home and one inner page: Performance 90+, Accessibility 95+, Best Practices 95+, SEO 100. Alt text on every image, one h1 per page, focus states visible, color contrast AA (including light text on light tints), title and meta description per page, schema present. Marquees pause and stop under reduced motion. Paragraphs use `text-wrap: pretty`, headings `balance`.

## 6. Hidden-error hunt
Follow `modules/hunt-hidden-errors` (instructions only). Verify each claimed issue against the real site before fixing.

## Report: qa/QA-REPORT.md
Table: check, result, evidence (screenshot or number), fixed (yes/no). Verdict `PASS` only if every requirement is fixed. Label leftovers as suggestions. Show Hadi the verdict and the top 5 fixes made.
