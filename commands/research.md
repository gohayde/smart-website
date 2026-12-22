---
description: Phase 2. Research the business, save the client's own words verbatim, check the form is complete, write brief.md with sources.
---

# /smart-website:research (gate 2)

Run every `node scripts/...` line from the project root; the scripts sit in the skill folder, or in `.smart-website/` once `install-hooks.mjs` has run. The rules in `skills/smart-website/SKILL.md` (ground rules, receipts, one owner per job) apply to every command.

## What it does
1. Researches the business and competitors silently, then saves the client's own words word for word to `docs/CLIENT-BRIEF.md`, with a working summary in `brief.md` where every fact points to a line of the client's form.
2. Prints the last line it received and asks "Is this the end of the form?", because a long paste can arrive cut short. Checks every form question has an answer or an explicit "Not answered".
3. Refuses the gate until the form is complete, the end-of-form card is answered yes and every fact has a source or is tagged ASSUMED.

## The gate it opens
`node scripts/gate.mjs done 2`. Needs `research-competitors`, `brief-form` (the form check) and, in the reference lane, `reference-breakdown`.

## How the receipts are made
`R` = `node scripts/run-skill.mjs`. Slash sub-skills use the three-step form (begin, run, finish with `--ran-by`). Scripts use `--exec`.

| Phase | Receipts (id: what makes it) |
| --- | --- |
| 2 | `research-competitors` (writes `private/COMPETITORS.md`, at least 3 ranked sites), `reference-breakdown` (reference lane; `BREAKDOWN.md` table of every section: job, surface, spacing, plus band colours, stagger, gaps, button style, footer structure, review layout, FAQ open colours, keep/change/drop). `brief.md` schema: business, audience, services, fees, hours, main action, constraints, assumptions. |

## Sub-skill commands and who runs them
| Step | Command | Who runs it |
| --- | --- | --- |
| Competitors, reference breakdown | Firecrawl and Chrome control; `modules/feel-creation`, `modules/reference-clone` (measure only) | Claude |
| Save the form | Write the client's words to `docs/CLIENT-BRIEF.md`, each question as `### Q: <question>` then the answer or `Not answered`. Never summarise or reword | Claude |
| Form check | `node scripts/check-brief.mjs --form` as receipt `brief-form` (`--reads docs/CLIENT-BRIEF.md,brief.md --writes private/brief-form.json`) | Claude |
| End-of-form card | `node scripts/cards.mjs record --id brief-end ...` | Claude asks, Hadi answers |
No Impeccable command runs in this phase.

## Questions
Every question is ONE button card (2 to 4 options, my pick first and marked (Recommended), one line of consequence each). Never a list of questions, a numbered list, a table of options or a long message before the card. Record each answered card with `node scripts/cards.mjs record` so the gate can see it. Where no card tool exists, ask one short question and stop. A question a file already answers (`docs/CLIENT-BRIEF.md`, `brief.md`, `WORKFLOW.md`) is never asked.

- `brief-end`: "Is this the end of the form?" (the last line received is printed first). Options: Yes, that is the end (Recommended) / No, more is coming. Asked after every save of `CLIENT-BRIEF.md`; the gate refuses while the answer is no or older than the file.
- One card per fact the form never answered and the site needs, one at a time: "The form does not give X. Leave it out or ask him?" Options: Leave it out (Recommended) / Ask the client.
- Business name and city, and the reference: researched first. If the research finds one real answer, it is a card ("Is this the business?" Yes / Different one). If nothing is found, ask ONE short free-text question and stop.

## Procedure
1. Ask only: business name and city (or Google profile or website link), and the reference (or "none"). Nothing else yet.
2. **Research silently, in parallel:** the business (services, hours, real reviews, team and credentials, logo, colours, photos), the industry words and ad rules, and **competitors**: the top 3 sites ranking for "{main service} {city}" plus 2 best-designed sites in the trade (Firecrawl, then open each in Chrome). Write `private/COMPETITORS.md`: pages, shared sections and trust signals, offers and calls to action, fonts and colours, speed, what they do badly, and a short "how we beat them" list. Never copy their text or images.
3. **The main interview.** Fill the info block from research, then ask only what is still missing, **one question at a time** (business name as branded, industry, phone, full address, primary city, owner first name, Google rating, review count, brand colour hex, services, who the customers are, the main action, anything to say or avoid). A skipped answer is researched. Save everything, as it comes, to **`brief.md`** (the one brief: business, audience, services, proof, offer, main action, brand, constraints, assumptions) and the sanitized facts to `docs/onboarding.json`.
4. **Reference lane:** capture the reference at 1440, 820 and 390 if it is a live site; a single desktop image means tablet and phone follow the course rules. Write `private/reference/BREAKDOWN.md` (sections in order and their jobs, type, spacing, grid, colours, radius, imagery, motion, micro-interactions, the one memorable idea, **the Rhythm** (surface order and the exact band colour used where) and **a keep / change / drop line with a one-line reason for every reference section**, see `references/cohesion.md`) using `references/course-design-rules.md`. Live site or video: `modules/feel-creation`. Image: `modules/reference-clone` (measure only). Keep target images in `private/reference/`.
5. **From-scratch lane:** write `private/DIRECTION-BRIEF.md`: the one idea only this business has, what the visitor came to do and the single main action, 3 sites in the trade and 3 outside it for ideas (never copied), one palette, two fonts, one radius pair and one hero idea, each with a reason. Check it against `references/quality-gallery.md`.
6. Goals in every lane: loads fast, ranks well, says what the business does on the first screen, has a real call to action on every screen, grows revenue.
**Gate:** `node scripts/gate.mjs done 2` (needs brief.md, onboarding.json, COMPETITORS.md and the breakdown or direction brief).


## Brief rules
- Fill the project's own claim words: write `docs/claims-vocab.json` from the client's own words (keys `services`, `conditions`, `sports`, `places`; every service, product, treatment, sport or place the client names) so `check-brief.mjs` can catch an invented one. Health wording (`references/claims-vocab-health.json`) loads only when `SCOPE.md` has a `Trade:` or `Regulated trade:` line for a health or regulated trade; write that line in `:lane`/`:research` when it applies. `check-content.mjs` rows for insurance, credentials and regulator are asked only for such a trade.
- **Capture.** `docs/CLIENT-BRIEF.md` holds the client's words verbatim. `brief.md` is the working summary; every fact line carries `[src: L<line>]` or `[src: L<from>-L<to>]` pointing into `CLIENT-BRIEF.md`, or `[ASSUMED]`. ASSUMED facts are listed in `private/brief-form.json` and must appear in HANDOFF.md.
- **Full-brief check.** The script prints the last line and flags an ending that looks cut off. Every form question needs an answer or `Not answered`.
- A client who answers in a later message: append it to `CLIENT-BRIEF.md` (never rewrite earlier text) and ask the end-of-form card again.
