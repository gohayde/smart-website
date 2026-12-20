---
name: launch-site
description: Development and launch checklist for a client site - GHL sub-account, forms and calendar wired and tested, SEO and AEO pass with claude-seo, analytics, domain and DNS on Cloudflare, social accounts, final Chrome check and a council launch review, then client approval and go-live. Use when the user says launch, go live, connect domain, connect the form to GHL, final check, or /smart-website is at phase 9.
---

> **/smart-website contract:** only the website parts apply in this workflow: SEO and AEO, schema, analytics events, form and contact checks, performance, and a preview. Production DNS, go-live, payment and approvals are outside this workflow and happen only when Hadi says yes for that exact version. GHL sub-account creation is outside; the GHL contact adapter (see `references/stack-and-state.md`) is in. `docs/onboarding.json` and `SCOPE.md` are produced in phases 2 and 4 of `/smart-website`.


# Launch Site

Order is fixed: verify everything on a protected, non-indexed preview; get client approval for that exact candidate; confirm the balance is paid per `SCOPE.md`; only then touch production. Nothing in sections 1 to 5 changes the live domain.

## 1. Backend (GHL or digital-home-backend)
The integration and account owners are in `SCOPE.md` (phase 0); the account, form, calendar and a preview-hostname test trigger were provisioned in phase 6. Phase 6 recorded the account, form and calendar IDs in `WORKFLOW.md`; here verify those same resources, do not create new ones. Record which existing trigger (if any) the new one replaces. Stage the production trigger (filtered to the live domain) switched off; switch it on only after approval and payment, and note in `qa/launch/ROLLBACK.md` how to restore the previous routing. Backend: GHL sub-account, or Luke's digital-home-backend (github.com/lukesbrave/digital-home-backend) for lead management. The GHL steps are below; for digital-home-backend, point the form at its lead endpoint and run the same submit tests.

- (Phase 6) The client's GHL sub-account was created from `docs/onboarding.json`; here, check business info, address, staff and hours are complete. On a rebuild with an existing account, change nothing the current site uses until cutover.
- Forms: give every form a clear, unique name (e.g. `rambrij-site-contact`). Send submissions to GHL (form embed, or webhook into an inbound-webhook workflow).
- Workflow trigger: for external forms use the external tracking event, filter event = form submitted, domain = the live domain, form = the named form. Add a test tag.
- Calendar: booking calendar embedded on Contact/Book, timezone right (Dubai clients: Asia/Dubai).
- Test on the preview: submit each form with clearly synthetic data; confirm contact created, tag added, workflow enrolled, notification received; make one test booking and confirm calendar, timezone and confirmation message. Screenshot proof into `private/launch/`, then delete the test contacts and booking.
- Never put a private webhook URL or API key in browser code. Use the provider's public form embed, or a Worker endpoint that validates input, blocks spam and keeps secrets server-side.

## 2. SEO and AEO
Run claude-seo (github.com/AgricIDaniel/claude-seo): titles, meta descriptions, headings, schema (LocalBusiness or the right subtype, Person for personal brands, FAQPage), sitemap.xml, robots.txt, canonical URLs, Open Graph images, internal links, FAQ answers written to be quoted by AI assistants. Link Google Business Profile.

## 3. Domain and hosting
Prepare on the preview: old-site redirects (map old URLs to new), www redirect. Before cutover, export the current DNS records and note the current production host or deployment ID, and write the rollback steps in `qa/launch/ROLLBACK.md`. Keep the client's email DNS records (MX, SPF, DKIM, DMARC) untouched.

## 4. Socials and tracking
Social profile links in footer and schema. Analytics (Cloudflare Web Analytics or GA4) and conversion events on calls, WhatsApp, forms and bookings. Cookie notice if needed.

## 5. Final checks
On the preview candidate: re-run `site-qa` sections 1, 4, 5 and 7 and run `hunt-hidden-errors` with Codex via council once ("launch check"). Every candidate is an immutable deployment ID. After any fix or client change, deploy a new ID, re-run the affected checks (section 7 for any copy change), and get Hadi's yes for that new ID. Do not repeat the council call for small fixes.

## 6. Approval and go-live
1. Send a protected URL pinned to the candidate's deployment ID (a per-deployment preview URL, never a reused alias); open it first and confirm it serves that ID. Ask the client to reply with the short candidate code in the message (e.g. `v3`). Keep one active approval request; confirm any reply without the code before recording it. Record URL, ID, code and the sent message together; if a replacement is sent, tell the client the earlier link is superseded. Message: "Here's your finished site. Reply 'approved' and we'll put it live." Final-round comments are opened and closed with `feedback-round`'s ledger steps, using the final allowance. Approval is recorded against the deployment ID.
2. Confirm the balance is paid. Log approval and payment in `WORKFLOW.md`.
3. Cutover: refuse if the approved deployment ID differs from the one being promoted. Production canonicals and robots.txt are already baked into the approved build; access protection and `noindex` live only on the preview hostname, so the artifact is promoted unchanged. Promote it, connect the custom domain, then on the live domain check: anonymous access, indexable headers, `/robots.txt` content, canonical URL on 2 pages, HTTPS, redirects, one form submission that enrolls exactly once and sends exactly one notification (switch old and new triggers in one step; on rollback restore the old trigger state), booking, and email still working (MX unchanged). Confirm the preview stays protected. Track cutover in the change log as three states: domain switched, production checks done, or rolled back. On resume, see what the domain serves and finish the outstanding checks or rollback before closing the pending line. If any critical check fails, roll back with `qa/launch/ROLLBACK.md` and tell Hadi.
4. Only if production checks are done and the live domain still serves the approved ID: submit sitemap.xml to Google Search Console, record go-live in `WORKFLOW.md`, hand off to `offboard-upsell`. After a rollback, stop here and leave phase 9 incomplete.
