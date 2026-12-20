---
name: site-qa
description: One full internal QA pass on a built website before any client sees it - impeccable critique and audit, taste pass, harden stress test, polish, performance and accessibility, Chrome checks on desktop and phone, form tests, and a Codex fresh-eyes review through council. Writes qa/QA-REPORT.md with a pass or fail verdict. Use when the user says site QA, QA this site, check everything, is it ready for the client, verify the site, or /smart-website is at phase 7.
---

> **/smart-website contract:** this module is the single QA pass of phase 8. Phase 8 does not run impeccable audit, polish, harden, the taste pass or hunt-hidden-errors separately; this module calls each of them once. Run it on the exact build Hadi approved, record the build version, and re-run only the affected checks after a fix. Lighthouse mobile is measured here (Home and one service page) and reported as a lab result.


# Site QA

Nothing goes to the client until this passes. Run checks in this order; fix requirement-level findings before moving on.

## 1. Build and load
`npm run build` passes with no errors. Start the site. Every `content` and `legal` page in `SITEMAP.json` loads with no console errors and no broken links (crawl internal links). A made-up URL shows the designed 404 page with HTTP status 404 (check on the deployed preview).

## 2. Design review (skills by name)
Score every page against the premium checklist and the five first-impression tests in `references/premium-standards.md` (in the smart-website skill).
1. `impeccable critique` on Home and one inner page.
2. `taste-skill:design-taste-frontend` critique: anything generic or AI-looking (default gradients, emoji icons, identical card grids, filler copy).
3. `impeccable audit`: tokens used vs `DESIGN.md` (no stray hex values or fonts), spacing scale, type scale.
4. Fixes, then `impeccable polish`.

## 3. Harden and stress test
`impeccable harden`, plus these checks:
- Forms: empty submit, very long text (20,000 characters), Arabic and emoji, invalid email and phone, double submit, slow network. Error messages are clear; nothing breaks the layout.
- Layout: long names and headlines do not overflow; no sideways scroll at 320, 390, 768, 1024, 1440 px.
- Missing images and slow fonts degrade cleanly.

## 4. Chrome checks (Claude in Chrome)
Desktop 1440 and phone 390 for every page: hero, nav and mobile menu, CTAs (tel:, WhatsApp, booking), forms, footer. Screenshot each into `qa/screens/`.

## 5. Performance, accessibility, SEO basics
Lighthouse (mobile) on Home: Performance 90+, Accessibility 95+, Best Practices 95+, SEO 100. Alt text on every image, one h1 per page, focus states visible, color contrast AA, title and meta description per page, schema present.

## 6. Fresh eyes
Run `hunt-hidden-errors` (Claude, then Codex via council). Verify each claimed issue against the real site before fixing.

## 7. Placeholders and claims
Check every page's `missing_information` entries and search the build for placeholder tokens. PASS only when every CTA reaches a real target (tel:, WhatsApp, booking, form endpoint), and every factual or regulated claim is confirmed by the client contact or removed. Record each disposition.

## Report: qa/QA-REPORT.md
Table: check, result, evidence (screenshot or number), fixed (yes/no). Record the preview commit or deployment ID the verdict applies to. Verdict `PASS` only if every requirement is fixed. Label leftovers as suggestions. Show Hadi the verdict and the top 5 fixes made.
