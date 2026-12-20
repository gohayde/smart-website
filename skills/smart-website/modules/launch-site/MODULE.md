---
name: launch-site
description: Development and launch checklist for a client site - GHL sub-account, forms and calendar wired and tested, SEO and AEO pass with claude-seo, analytics, domain and DNS on Cloudflare, social accounts, final Chrome check and a council launch review, then client approval and go-live. Use when the user says launch, go live, connect domain, connect the form to GHL, final check, or /smart-website is at phase 9.
---

> **/smart-website contract:** only the website parts apply in this workflow: SEO and AEO, schema, analytics events, form and contact checks, performance, and a preview. Production DNS, go-live, payment and approvals are outside this workflow and happen only when Hadi says yes for that exact version. GHL sub-account creation is outside; the GHL contact adapter (see `references/stack-and-state.md`) is in. `docs/onboarding.json` and `SCOPE.md` are produced in phases 2 and 4 of `/smart-website`.


# Launch Site

## 1. Backend (GHL or digital-home-backend)
Decide per client and note it in `SCOPE.md`: GHL sub-account, or Luke's digital-home-backend (github.com/lukesbrave/digital-home-backend) for lead management. The GHL steps are below; for digital-home-backend, point the form at its lead endpoint and run the same submit tests.

- Create the client's GHL sub-account with the details from `docs/onboarding.json` (business info, address, staff, hours).
- Forms: give every form a clear, unique name (e.g. `rambrij-site-contact`). Send submissions to GHL (form embed, or webhook into an inbound-webhook workflow).
- Workflow trigger: for external forms use the external tracking event, filter event = form submitted, domain = the live domain, form = the named form. Add a test tag.
- Calendar: booking calendar embedded on Contact/Book, timezone right (Dubai clients: Asia/Dubai).
- Test: submit each form on the live domain; confirm contact created, tag added, workflow enrolled, notification received. Screenshot proof into `qa/launch/`.

## 2. SEO and AEO
Run claude-seo (github.com/AgricIDaniel/claude-seo): titles, meta descriptions, headings, schema (LocalBusiness or the right subtype, Person for personal brands, FAQPage), sitemap.xml, robots.txt, canonical URLs, Open Graph images, internal links, FAQ answers written to be quoted by AI assistants. Link Google Business Profile.

## 3. Domain and hosting
Cloudflare: custom domain on the Worker, DNS records, HTTPS, www redirect, old-site redirects (map old URLs to new). Keep the client's email DNS records untouched.

## 4. Socials and tracking
Social profile links in footer and schema. Analytics (Cloudflare Web Analytics or GA4) and conversion events on calls, WhatsApp, forms and bookings. Cookie notice if needed.

## 5. Final checks
Re-run `site-qa` sections 1, 4 and 5 on the live domain. Run `hunt-hidden-errors` with Codex via council on the live site ("launch check"). Fix confirmed issues.

## 6. Approval and go-live
Send the final site (Pastel or the live link): "Here's your finished site. Reply 'approved' and we'll announce it." Log approval in `WORKFLOW.md`. Then hand off to `offboard-upsell`.
