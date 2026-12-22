# Scoring rubric (phase 7)

Why this exists: a builder that grades its own work drifts to 8 out of 10 on anything tidy. Anchors and evidence stop that. Hadi cannot yet judge taste alone, so every score also teaches him what good looks like.

## Rules for scoring
1. **Evidence or it does not count.** Next to every score write the proof: a measured value, a screenshot crop path, a Lighthouse number, or a scroll-frame path. "Looks good" is not evidence.
2. **Score against the right target.** Reference lane: the reference image plus the approved mock. From-scratch lane: the direction brief plus the approved mock. Never score by raw pixel match alone, because a better design for the new business should differ from the reference in photos, copy, color and page length. Use pixel diff only for regions that must match (grid, spacing, type scale) and to catch regressions.
3. **Calibrate on the gallery.** Before round 1, open `quality-gallery.md` and look at two entries. A 10 means "sits comfortably next to those".
4. **Blind check once.** In the last round a fresh reviewer (a subagent or a council guest) gets only the screenshots, the target and this rubric, never the build chat. If its score is 1 or more below yours on any dimension, use the lower score.

## Anchors (same meaning for every dimension)
- **0:** broken or absent.
- **4:** a clear defect a visitor would notice.
- **6:** competent, but looks like a template; visible weaknesses.
- **8:** intentional and coherent; no defect found; could ship.
- **10:** exceptional; a specific detail makes it memorable; comparable to the gallery.

## Dimensions (each 0 to 10)
| Dimension | What an 8 needs, in plain terms |
| --- | --- |
| Hierarchy | On phone and desktop the eye reads: offer, strongest proof, next action, in that order. Three clear levels (primary, secondary, tertiary). |
| Spacing and rhythm | One spacing scale. Same section padding pattern. Nothing cramped. Space is used to group and separate. |
| Typography | Two fonts max, none banned, one type scale, body 45 to 75 characters per line, no browser default fonts on nav, buttons or numbers. |
| Color and contrast | Brand colors only plus the soft tint. Text contrast 4.5:1 (large text 3:1). One accent for actions. |
| Imagery | Real, specific, sharp. No generic stock scenes. Consistent treatment. Alt text. Right size for the slot. |
| Motion | Headline first, then support text, then image, then small details. Short, same pattern in every section, nothing stuck hidden, reduced motion works. |
| Micro-interactions | Hover, focus, press and form-sent states exist and feel consistent. |
| Story flow | Each section has one job moving the visitor toward the action. Nothing without a role. |
| Distinction | One idea that only this business could have. A visitor could not mistake it for another clinic or shop in the same trade. |
| Conversion clarity | First screen says what, where and for whom. The call to action is visible on every screen. Trust proof sits near it. The contact route really works. |
| Mobile | Every section re-composed for 390 wide, not just stacked. Tap targets 44 by 44 or more. No horizontal scroll. |

## Cohesion scores (each 0 to 10, ship threshold 8, screenshot evidence each)
| Dimension | What an 8 needs |
| --- | --- |
| Colour rhythm | Surfaces follow `RHYTHM.md`; no two dark sections touch; bands sit only between light or light and dark; no raw hex in section CSS; if `RHYTHM.md` declares `Rhythm edges:` the page starts and ends as declared; otherwise the edges are free. |
| Spacing | One container, one 12-column grid, four spacing steps; heading-to-content gaps equal across sections; hero items and images share columns. |
| Type | One scale, same heading and body treatment in every section, no one-off sizes. |
| Card consistency | One card component everywhere; same image ratio, icon slot and action; stagger only by the shared offset token. |
| State coverage | Hover, focus, open and active are designed and screenshotted for accordion (including the last item), cards, buttons and every form step. |
Write them in `private/score-N.md` exactly as `Cohesion <dimension> | <score> | <evidence path>` for `colour rhythm`, `spacing`, `type`, `card consistency`, `state coverage`. `gate.mjs` reads these lines and refuses phase 7 below 8. Details: `references/cohesion.md`.

## Pass conditions that are not averages
- **Distinction on Home must be 8 or more.** The reviewer must name the specific proof, image, service detail or composition that makes the site recognisable as this business, and the section where it appears. If it cannot, Distinction is 6 or lower.
- **Deliberate variation:** reward changes of pacing, scale and emphasis between sections inside one design system. Penalise the same padding, same reveal and same card in every section.
- **Anti-slop floor (measured by the audit script plus eyes):** no emoji in headings, buttons or nav; at most 2 font families; eyebrow labels over fewer than 60% of H2s; no default indigo or violet gradient unless it is in `BRAND-KIT.md`; none of the banned copy phrases in `references/copy-rules.md`.
- **Multi-page scope:** score the full rubric on Home (Home first is the default); once the other pages are open, also one primary service page and Contact (one per distinct layout). Run the audit script Floor checks on every route in `SITEMAP.json`; any Floor failure on any route blocks exit.
- **Base lane:** score against the base populated screenshots (the target), not a reference. Distinction is judged on what the client-specific fill adds.

## Floor checks (independent blockers; any fail means not done, whatever the scores)
- Banned font or a stray browser default font in use.
- Contrast below AA, missing focus states, or reduced motion ignored.
- Horizontal overflow at 320, 390, 820 or 1440.
- Content stuck at opacity 0 after load or after scroll.
- Contact route broken (button, link, form, thank-you) or conversion event missing.
- Unsupported claim, invented review, rating, price or credential.
- Placeholder text, old client name, `[brackets]`, `$[PRICE]` left in.
- Lighthouse mobile Performance below 90 on Home or on one service page (lab result, say so).

## Loop and exit
- **Round 1 (baseline):** run `scripts/audit-page.mjs` and the score. Fix the three biggest gaps only.
- **Round 2 and 3:** fix again, re-measure only affected sections and widths, confirm no regression.
- **Rounds 4 and 5:** only while a named gap is measurably improving. Otherwise stop.
- **Exit:** all Floor checks pass, average 8 or more, no dimension under 7, every Cohesion score 8 or more, no material gap, blind check done.
- **If it still fails after the cap:** stop. Structural problem: go back to the mock. Implementation problem (forms, accessibility, speed): go to the relevant build step. Show Hadi the side-by-side crops and the one blocker. Do not burn more rounds.
- **Teach Hadi:** after each round show him the section crops (`sbs.mjs`) with three plain lines: what was off, what changed, why it looks better. He judges the look; he is never asked to read the numbers.

## Score file format (`private/score-N.md`)
```
Round N, date, build version
Dimension | score | evidence (path or value) | gap
Floor checks | pass or fail | evidence
Cohesion colour rhythm | 8 | private/audit-N/sections/...
Cohesion spacing | 8 | ...
Cohesion type | 8 | ...
Cohesion card consistency | 8 | ...
Cohesion state coverage | 8 | private/audit-N/states/...
Top 3 gaps and the fix chosen
```
