# Principles library (grows over time; ask Hadi one at a time, in phase 2)

This is an **open library, not a fixed list**. Every project checks EVERY entry below. Hadi adds new principles whenever he finds a good one (a design he likes, a course note, a client lesson). To add one: append a row to the table with the next number, a one-line question, and a default, then commit. When Hadi pastes a description of a design or a tip, extract its principles, show him the new rows, and add them once he agrees. Mark retired ones `(retired)` instead of deleting them.

Seed entries come from the chiropractor clinic design Hadi chose as a model (2026-12-20). Before the sitemap is final, go through every row and ask Hadi each one, **one at a time**, in simple English. Give a recommendation from the client's onboarding answers with each. Record every answer in `SITEMAP.json` (`features`, keyed by row number) and `CONTEXT.md`. Hadi is asked with button popups where he can.

| # | Feature | Ask | Default if the client said nothing |
|---|---|---|---|
| 1 | Online booking and intake | Real booking and intake forms, a design-only form plus WhatsApp, or none? | Design-only form + WhatsApp. Real booking needs a backend, so it is a later upgrade. |
| 2 | Interactive pain map | Clickable body map to find the right treatment: now, later upgrade, or skip? | Later upgrade. Leave room for it in the layout. |
| 3 | Treatment and adjustment pages | One page per treatment or condition, or one services page? | One page each (better local search and clearer for patients). |
| 4 | Recovery stories and reviews | Real written reviews only, reviews plus video stories, or add proof later? | Real written reviews only. Never invent testimonials. Video and before/after only with patient consent and any permit the regulator requires (UAE health ads: DHA permit). |
| 5 | Local SEO | Full local setup or basics only? | Full: city and area terms on every page, local business schema, Google Business Profile link, map, fast pages. Run it through the SEO skill at phase 8. |
| 6 | Insurance and fees | Show fees plainly, hide fees, or fees plus online payment? | Show fees plainly and state what insurance covers. Online payment is a later upgrade. |

Hadi's standing rules (2026-12-20), for EVERY project:
- **One page per service, always.** Never merge services into one page. Each service gets its own page with what it is, who it is for, what to expect, price if public, FAQ and a booking call to action.
- **Always come up with interactive feature ideas for the project** (the way the pain map fits a chiropractor) and ask Hadi about each, one at a time, with a recommendation and a default. Think about what a visitor in this niche wants to find out or do before they call. Examples by niche: body pain map (clinics), instant quote or cost calculator (contractors, flooring), before/after slider (renovation, dental, cosmetic), service area checker by postcode, quiz that recommends a service, booking calendar, project gallery filter, comparison table, 3D or visual product viewer, FAQ search. Propose 2 to 4 that fit, never a generic list.
- Go through every row of the table for every project; swap in the niche's equivalent where a row does not fit.

Rules:
- Ask one question per message, wait for the answer, then ask the next.
- "Later upgrade" answers go on the offboard/upsell list (the later-upgrades list in the handoff).
- Skip a question only when onboarding already answered it. Say so and confirm in one line.
- Booking, payment and form backends follow the backend chosen in phase 3 (WhatsApp, GHL or Digital Home).
- Same idea for other industries: swap the six for the equivalent proof, booking and pricing questions (for example estimates and project galleries for contractors).

- **Interactive 3D object (default idea for body, product or place topics):** offer a clickable 3D model (for example a spine or a building). Lazy-loaded, flat fallback image, keyboard access, no autoplay under reduced motion, frame rate tested on a real phone.
