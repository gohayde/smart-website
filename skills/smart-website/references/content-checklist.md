# Content checklist: does the site say what visitors need?

Looks are not enough: the owner must feel the whole message is there. `scripts/check-content.mjs` marks each row **found**, **missing** or **not applicable** (reason in `private/content-na.json`), as receipt `content-check` in phase 4 (on the content JSON) and `content-check-final` before handoff (on the built pages). A missing row becomes ONE card: "The client has not told us X. Leave it out or ask him?" Nothing is invented to fill a row; a fact the client never gave is never added (`docs/CLIENT-BRIEF.md` wins).

For a local service business the page set must answer, in a sensible order and findable from the header or footer:

| Group | Rows |
| --- | --- |
| Who | name, credentials, years, story, photo, what makes this person different (the client's words) |
| What | every service or condition, what a visit involves, who it is for, how long, what it costs, what to bring |
| Proof | real reviews with consent status, rating only if real (read from the source, never rounded up), associations |
| How to reach and book | the main CTA (the client's label), phone, WhatsApp, hours, response time if the client gave it, parking and how to arrive |
| Where | address, map, the Directions button opening the map app, nearby landmarks, area served |
| Questions | FAQ from the client's own answers, payment, insurance, first-visit steps |
| Trust and legal | privacy, terms if needed, regulator rules (`references/regulated-trades.md`) |

## Structure rule
One idea per section. No section repeats another. The order follows the visitor's questions: what is this, can I trust it, what will it cost, how do I book. Each `SECTION-MAP.json` row carries `visitor_question` (`what`, `trust`, `cost`, `book`, `other`) and the check fails when a later question comes before an earlier one or two sections share a headline.

## Also checked (see `scripts/check-brief.mjs`)
- Brief coverage: every fact the client gave that a visitor needs appears on the site, or is in `docs/left-out.json` with a reason.
- Outcome promises ("cured", "fixed", "guaranteed") and unearned superlatives are claims the client never made; they fail.
