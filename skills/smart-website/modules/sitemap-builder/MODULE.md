---
name: sitemap-builder
description: Build a client website sitemap (pages, sections per page, target keyword, conversion action) from the onboarding JSON, using GoHayde's standard local-business page set and the package page limit. Hadi approves it; the client is not asked. Outputs SITEMAP.json for website-pass. Use when the user says sitemap, site structure, which pages, page list, or /smart-website is at phase 2.
---

> **/smart-website contract:** runs in phase 4, before the Confirm gate, from `docs/onboarding.json` (written in phase 2). Include Home, one page per service, About, Contact, privacy, 404.


# Sitemap Builder

Hadi decides the sitemap. Clients are not asked to approve structure.

## Standard page set (adapt, don't copy blindly)
- **Home**
- **One page per main service** (the money pages for local SEO). Group small services onto one page if the package limit is tight.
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
  "pages": [ { "slug" ("home" for /), "route" (e.g. "/", "/services/termite"), "kind" ("content" | "legal" | "fallback"), "counts_toward_cap" (true|false), "title", "goal" (one sentence),
     "target_keyword" (local, e.g. "sports chiropractor Dubai"),
     "conversion_action",
     "sections": [ { "id", "type", "purpose", "content_source": "form" | "needs_client" | "we_write" } ] } ],
  "navigation": [labels in order], "footer_links": [...],
  (legal pages and the 404 are entries in pages[] with kind "legal" or "fallback" and counts_toward_cap false; the 404 must return status 404),
  "out_of_scope": [pages or features mentioned but not in the package],
  "missing_from_client": [facts, photos, logins still needed]
}
Rules: never exceed {N} content pages; extra wants go to out_of_scope. Order homepage
sections by what converts in this niche (calls and bookings for clinics, quotes for
contractors). One clear conversion action per page. No invented facts, prices, awards,
reviews or years in business. Regulated niches (medical, legal, finance): flag claims
that need a license or ad permit.
```

## Steps
1. Read `docs/onboarding.json` and `SCOPE.md` (page limit).
2. Run the prompt, save `SITEMAP.json`.
3. Check: page count within scope, every service has a home, no invented facts, every page has a conversion action, regulated-claim flags noted.
4. Show Hadi a 10-line summary (pages, nav, what's out of scope, what's missing). Ask: "Approve this sitemap?" Lock it in `WORKFLOW.md` on yes.
