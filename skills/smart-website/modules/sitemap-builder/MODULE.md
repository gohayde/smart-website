---
name: sitemap-builder
description: Build a client website sitemap (pages, sections per page, target keyword, conversion action) from the onboarding JSON, using GoHayde's standard local-business page set and the package page limit. Hadi approves it; the client is not asked. Outputs SITEMAP.json for website-pass. Use when the user says sitemap, site structure, which pages, page list, or /smart-website is at phase 2.
---

> **/smart-website contract:** runs in phase 4, before the Confirm gate, from `docs/onboarding.json` (written in phase 2). Include Home, one page per service, About, Contact, privacy, 404.

> **Smart-website overrides:** `SCOPE.md` is written first from the facts, so the page limit exists before this runs. Its own approval step is skipped: the sitemap is shown once to Hadi inside the phase 4 confirm. Feature questions are asked in phase 3 (batched in one popup); do not ask them again here. Apply the service-page recipe and the reviews rule from `modules/website-pass` here, at planning time.


# Sitemap Builder

Hadi decides the sitemap. Clients are not asked to approve structure.

## Required-sections checklist (hard)
Before the sitemap is final, write `private/REQUIRED-SECTIONS.md`: header, footer, reviews (video plus text cards, per `references/reviews-pattern.md`), FAQ, fees and hours, main action, and any tool the brief asks for (for example a "See my problem" selector). Each line is ticked with the page that holds it, or marked out with a reason. End with `Signed off: yes`. `gate.mjs` refuses phase 4 without it. Also list each card section's `cards` slots for the section map (`references/cohesion.md`).

## Standard page set (adapt, don't copy blindly)
- **Home**
- **One page per main service** (the money pages for local SEO). One page per service always; never group services. If the page limit is tight, raise it as a scope decision.
- **About** (for a personal brand: the person's story, credentials, approach)
- **Reviews / Results** (only if real reviews or results exist; otherwise fold into Home)
- **FAQ**
- **Blog** (index page plus 0 to 3 starter posts if the package includes them)
- **Contact / Book**
- **Legal, always, not counted toward the page limit:** Privacy Policy, Terms of Use, cookie notice if analytics are used, 404 page.
- Location pages only when the client serves several named areas and the package includes them.

## Prompt (run it on docs/onboarding.json)
```text
You are a senior web strategist for local service businesses.
Input: the onboarding JSON and the package page limit {N} (legal pages and 404 don't count).
Return ONE JSON object, no prose, no emojis:
{
  "business": {name, niche, location, primary_conversion, secondary_conversion},
  "pages": [ { "slug", "title", "goal" (one sentence),
     "target_keyword" (local, e.g. "sports chiropractor Dubai"),
     "conversion_action",
     "sections": [ { "id", "type", "purpose", "content_source": "form" | "needs_client" | "we_write" } ] } ],
  "navigation": [labels in order], "footer_links": [...],
  "legal_pages": ["privacy-policy","terms","404"],
  "out_of_scope": [pages or features mentioned but not in the package],
  "missing_from_client": [facts, photos, logins still needed]
}
Rules: never exceed {N} content pages; extra wants go to out_of_scope. Order homepage
sections by what converts in this niche (calls and bookings for clinics, quotes for
contractors). One clear conversion action per page. No invented facts, prices, awards,
reviews or years in business. Regulated niches (medical, legal, finance): flag claims
that need a license or ad permit.
```

## Feature questions
One page per service, always (never combine services). Also come up with 2 to 4 interactive feature ideas that fit this niche and ask Hadi about each (button popup, recommendation first).

Before finalizing, read `references/principles-library.md` (open library, grows over time) and ask Hadi every row, one at a time. Store the answers in `SITEMAP.json` under `features` and adjust pages to match (for example one page per treatment).

## Steps
1. Read `docs/onboarding.json` and `SCOPE.md` (page limit).
2. Run the prompt, save `SITEMAP.json`.
3. Check: page count within scope, every service has a home, no invented facts, every page has a conversion action, regulated-claim flags noted.
4. Show Hadi a 10-line summary (pages, nav, what's out of scope, what's missing). Ask: "Approve this sitemap?" Lock it in `WORKFLOW.md` on yes.

## One flow: pages, then sections, then content
Sitemap and content are one flow with two approvals.
1. **Pages:** list the pages (one page per service or per condition with its treatment, always).
2. **Sections per page:** for each page, list its sections with the real number of items. These are what gets built. They are never copied from the reference. Hadi approves pages and sections together.
3. **Content per section:** run `website-pass` for each page so every section has its real text in `content/<slug>.json` (one JSON block = one section).
Clinics: one page per condition that also covers its treatment, with a booking button on the same page.
At build time each block is mapped to the best-fitting section of the approved reference or base template, never poured into a layout that does not fit.
