---
name: website-pass
description: Turn one messy paste of raw business info (Google Maps, Instagram, menu/services, reviews, hours, prices, contact details) directly into a single, implementation-ready homepage content+layout+SEO JSON — no styling, no emojis, structure decided fresh from the niche, with per-section layout notes, schema markup, content rules, image requirements, and a missing-information checklist. Use whenever the user pastes raw/messy business info and wants "the json", a full content and layout json, website copy, a content JSON, a customization JSON for an existing page, or a from-scratch landing page starting with content. This single skill covers both fresh-build structure decisions and content generation for an already-locked sitemap — it replaces separate website-copy / homepage-content-json steps.
---

> **/smart-website contract:** runs in phase 4 and writes `content/<slug>.json` per page (internal, never shown to Hadi). Content comes from the facts file and research, not pasted from the client.

> **Smart-website overrides:** (1) No per-section keep-or-replace questions and no copy-paste wrapper output: write `content/<slug>.json` directly and silently. (2) In the base lane run in **slot-fill mode**: output strictly against `slots.schema.json`, then `node scripts/validate-slots.mjs`. (3) Load `references/copy-rules.md` (banned phrases, Arabic and RTL). (4) Service-page recipe: keyword H1, short intro, the real sub-services, why choose us, areas served, `tel:` call link, and local FAQs only for real questions; never pad to a fixed count. (5) Shared business facts live only in `content/site.json`. (6) Use the prompt and output shape in `references/content-json-prompt.md` as the starting point; where it differs from the long recipe below, the prompt file and `SKILL.md` win.


# Website Pass

## Purpose

The user dumps messy real business info in one message (Google Maps listing, Instagram bio/stats, menu or service list with prices, reviews, hours, address, phone) and wants exactly one artifact back: a full, build-ready homepage JSON — structure, content, SEO, and implementation guardrails in one file.

This is the single content-generation skill for the website workflow. It covers both cases:

- **Fresh build** — no existing sitemap or design. Decide the best section structure for the niche as part of the output.
- **Existing sitemap/design already locked** — if the user supplies an approved sitemap or existing homepage sections (e.g. from `setup-website-project`'s B3/B4 state, or `CONTEXT.md`), generate content that fits those sections instead of inventing a new structure. Do not redesign or reorder sections that are explicitly marked as locked.

There is no separate copy-polish pass and no separate content-mapping pass — this skill produces final, implementation-ready prose and structure in one output.

## When to use

Use `website-pass` any time the user pastes raw/messy business info and wants a content+layout JSON — whether that's a brand-new landing page, or content to drop into an already-designed homepage. If invoked from inside `setup-website-project`, it fulfills both the B4 (Content Intake + Content JSON) step and the C1 (Website Copy) step in one pass — no separate handoff between them is needed.

## Existing Layout Adaptation

Before deciding structure, check whether an existing homepage/project is available to inspect (current components, a running dev site, `CONTEXT.md`, or files the user points to). This check is **mandatory, not conditional on it seeming useful** — always look before falling back to a from-scratch structure. If a project is available:

- Read the actual current section structure and any distinctive working UI patterns (e.g. a menu button that opens a widget/modal rather than an inline list, a specific hero mechanic, a sticky cart, a particular nav behavior) — don't just infer structure from a written sitemap if real components exist to read directly.
- List every existing homepage section back to the user (by name/id, one line each) and **ask a single per-section keep-or-replace question**, framed around visual quality specifically — e.g. "which of these sections already look good as-is (keep the design, only swap content) vs. which should be redesigned along with the new content?" — before generating the JSON: for each existing section, does the user want (a) keep this section's current layout/mechanic exactly, only swap its text/data content, or (b) fully replace this section's layout with a new one driven by the JSON. Use a compact combined format (e.g. a numbered list the user can answer in one line: "1 keep, 2 replace, 3 keep...") rather than one question per section. If the user doesn't answer this and instead says `skip` or "you decide," default every section to **keep current layout, content-only swap** — replacing layout is never the silent default.
- **Always ask what new sections the user wants, as its own explicit question — do not wait passively for the supplied content to happen to justify one.** New sections are not just an incidental side effect of content that doesn't fit an existing section; proactively ask (e.g. "are there any sections you want added that the current site doesn't have — testimonials, FAQ, gallery, etc.?") as part of the same intake pass. Combine this with the keep/replace question rather than sending it separately.
- **There is no valid outcome where new sections are ruled out by default.** Adding a new section on top of the existing structure is required whenever the supplied content or the user's explicit answer supports it — never conclude "no new sections needed" as a way to avoid the work, and never suppress a section the content clearly justifies just because the existing structure didn't have a slot for it already. If the paste contains strong material the current homepage has no section for yet (e.g. real reviews and no social-proof section, a services list and no services section), propose it as an additive new section alongside the existing ones — this is the expected, default behavior for that situation, not an optional enhancement. New sections don't need the keep/replace question — they're additive by definition.
- Never remove, merge, or reorder existing sections, and never change a "keep layout" section's distinctive UI mechanic, without explicit user sign-off. A user marking a section "replace" is that sign-off for that section only — it doesn't extend to sections marked "keep."
- Record each section's resolved mode (`keep_layout` or `replace_layout`) directly on that section object in the output (see `page_structure` in Output Format) so the handoff prompt can tell the coding agent exactly which sections to leave alone.
- If there is no existing homepage/project to inspect at all, build the full section structure from scratch per the niche, as described in the Workflow section below — the keep/replace question does not apply to a fresh build.
- If the user has both a locked sitemap in `CONTEXT.md` and real existing components, prefer reading the real components — they're more precise than a written summary and may include mechanics (like a menu widget) that a text sitemap wouldn't fully capture.
- `layout` fields in the output should describe the existing structure's actual shape when adapting to it (e.g. "menu section links to existing menu-widget modal, not inline list") rather than a generic invented layout description.

## Per-page mode (inside /smart-website)

When `SITEMAP.json` and `docs/onboarding.json` exist in the project, run in per-page mode instead of the paste-first intake:

- **Input:** the approved `SITEMAP.json` plus one page slug (homepage first). Read facts from `docs/onboarding.json` first; do not ask for anything the form already holds. Ask only for what is still missing, in one message.
- **Structure is fixed:** write only that page's sections, in the sitemap's order, with the sitemap's section ids. Do not add or drop sections; suggest changes to Hadi separately.
- **Tighter copy:** headlines max 8 words, subheads max 20 words, paragraphs max 40 words, max 3 bullets per card, one primary CTA per section. Local niches read on phones: shorter wins.
- **Shared parts once:** navigation, footer and `seo_content.structured_data` for the business live in the homepage JSON; inner pages reference them and add only their own page SEO (title, meta, target keyword from the sitemap, FAQ schema where relevant).
- **Output:** save to `content/<slug>.json` (same output format as below) and print the wrapped handoff prompt. The client does not review the JSON; they see it inside the design.
- **Regulated niches** (medical, legal, finance): no outcome guarantees or before/after claims; flag anything needing a license or ad permit under `missing_information`.

## Workflow

1. If the user has already pasted the messy info in the same message that invoked this skill, do not re-ask for it — use it directly.
2. If the user invokes this skill without pasting the current business information, or says that new information is coming, **always pause and ask for it before generating any JSON**. Do this even when `CONTEXT.md`, existing components, or older project notes contain enough information to infer a business. Existing material is context only; it is not permission to assume it is the current content source of truth.
3. Use `AskUserQuestion` for this intake rather than one dense paragraph of plain text. A free-text paste request (business/contact details, menu/services with prices, ordering/booking URLs, policies, reviews, hours, social links, copy constraints) doesn't fit multiple-choice options well, so phrase it as a single focused, clearly-scoped question asking the user to paste everything in one reply — the goal is a clean, scannable ask, not a wall of text bundling five different topics. Explicitly say they can write `skip` for any unavailable field.
4. Only after the user answers, check whether an approved sitemap, existing homepage sections, or `CONTEXT.md` content was supplied or referenced. If so, apply Existing Layout Adaptation above: read the real components, list existing sections back to the user, then use `AskUserQuestion` (multi-select or per-section options, e.g. "Keep layout" / "Replace layout") for the keep/replace decision instead of a numbered plain-text list. Treat unresolved sections as `keep_layout` by default — never assume `replace_layout` silently.
5. If key facts are missing after that intake, ask **one** combined follow-up only for the missing essentials (this can be combined with the keep/replace question in the same message rather than sent separately), then proceed. Do not interrogate section-by-section beyond that.
6. If the user says `skip` on anything, make the strongest expert assumption for that field and log it under `missing_information` or an `assumptions`-equivalent note rather than blocking.
7. Read every fact out of the paste: business name (and any secondary-language name), tagline/bio lines, niche/category, location(s)/address(es)/plus codes, phone/WhatsApp, Instagram/social handles and stats, hours (weekday/weekend if different), price range or per-person spend, reviews (quotes + source, with reviewer name only if supplied), menu/service/product items with full descriptions, prices, and allergens/specs if given, ratings/review counts, ordering/booking links, and any explicit constraints the user states (e.g. "no styling", "no emojis", "walk-in only", "no reservations").
8. Decide the best homepage section order for this specific niche if no structure is locked — do not default to a fixed template. A restaurant, a car detailing shop, and a SaaS product should not get the same skeleton. Lead with what drives the primary conversion for that niche (e.g. directions/walk-in for a restaurant, booking for a service business, signup for SaaS).
8.5. **Before finalizing structure, explicitly enumerate every real benefit this business brings to its customers** (not just one `customer_benefits` array entry each) — every concrete way it makes the customer's life/business better, grounded in what was actually supplied (real differentiators, real specs, real turnaround times, real guarantees, real outcomes). This enumeration should drive which sections exist and what each section's content emphasizes, not just fill one field after structure is already decided. A landing page that leads with benefits reads as obviously more persuasive than one that leads with generic feature/service listing — treat "what does the visitor actually gain from this" as the organizing question for the whole page, not a single bullet list buried in `site_strategy`.
9. Generate the JSON per Output Format below.
10. Output the JSON wrapped in the handoff prompt below, in a single fenced code block. Nothing before it, nothing after it — no preamble, no explanation — unless the user asked a direct question that needs a text answer first.

### Handoff prompt wrapper

Wrap the generated JSON in this prompt shape so the user can copy/paste it straight to a coding agent (the agent already has the existing site's styling and components — this tells it to swap content only, per-section layout mode, not rebuild the whole design).

If any section in `page_structure` has `layout_mode`, use this fuller wrapper so the coding agent gets the per-section instruction, not just a blanket "remove everything":

```text
Apply this content to the website. Every section below has a layout_mode:

- keep_layout: do NOT touch this section's structure, markup, or styling — only swap its text/data content for the new content given.
- replace_layout: replace this section's layout and content per the layout/content given.
- new_section: this is a new section to add in the given position — build it using the site's existing design system (colors, fonts, spacing, component patterns), not a generic template.

Keep the overall site styling (colors, fonts, spacing) exactly the same everywhere.

<the JSON here>
```

If no section has a `layout_mode` (e.g. a from-scratch build with no existing project), use the simpler original wrapper:

```text
remove all the content
keep the styling exactly the same
use this content for the website:

<the JSON here>
```

## Gotchas (recurring issues from real runs — check these every time)

- **Google rating/review stats over-placed beyond what's actually wanted.** This has happened repeatedly: a real rating (e.g. "4.2 on Google") gets inserted prominently into multiple sections (footer, directions/location block) as a trust signal, when the actual number wasn't strong enough to be a selling point there, or the user only wanted it used once, lightly. Treat a supplied rating as data to place thoughtfully, not a trust badge to maximize exposure for — surface it once in the section where it's most persuasive (usually near a review/testimonial section), and don't default to repeating it in the footer or other sections just because the number was available.
- **Generic, unmotivated filler copy.** This has happened repeatedly: taglines, section intros, or headers that read as templated boilerplate ("Experience the difference," "Quality you can trust") rather than being genuinely grounded in what the business actually said about itself in the raw paste. Before finalizing any headline/tagline, check it traces back to something specific the user actually supplied (a real differentiator, a real menu item, a real location detail) — if a line could be dropped into any other business's site in the same niche unchanged, rewrite it to be specific to this one.
- **Silently deciding no new sections are needed.** This has happened: the output sticks to the existing section structure even when the supplied content clearly justified something new, effectively treating "no new sections" as a safe default. It is not a safe default — see the Existing Layout Adaptation rule above. If in doubt about whether a new section is justified, propose it and let the user say no, rather than omitting it and letting the user never see the option.

## Hard rules

- No visual styling, no CSS, no color tokens, no typography, no animation instructions — content, layout structure, and SEO/schema data only. `layout` fields describe content order and structural arrangement (e.g. "two-column", "stacked cards"), never colors, fonts, spacing, or motion.
- No emojis anywhere in the output, even if the source material (e.g. an Instagram bio) contains them — strip them out.
- Do not invent prices, ratings, review counts, awards, team size, "since [year]" claims, ordering URLs, or any fact not present in what the user pasted. If a section would benefit from a fact that wasn't supplied, mark it with a placeholder/status flag (e.g. `"content_status": "Placeholder until confirmed"`, `"REPLACE_WITH_CONFIRMED_..."`) and add it to `missing_information` — never fabricate it silently.
- Preserve exact menu/service prices, item names, and descriptions as given — do not round, rename, or "improve" them. Only light grammar/capitalization cleanup is allowed.
- If fewer than three verified 5-star reviews exist, omit the reviews section entirely and log it in `missing_information`; never use placeholder review slots. Real review quotes may be used verbatim (light grammar cleanup only) with their source noted and reviewer identity marked accurately (real name if given, otherwise "Verified [Platform] Reviewer" or similar — never invent a name). Never fabricate testimonials; if none were supplied, omit the reviews section (preview builds may show clearly marked sample reviews only with `PREVIEW_SAMPLE_REVIEWS=1`, never in an export).
- Decide structure based on niche: e.g. a restaurant needs menu-forward sections (categories, dishes with prices, drinks, allergen notice) and reservation/walk-in info; a service business needs services-forward sections, proof, and a booking CTA; a product/SaaS page needs feature/benefit-forward sections and a signup CTA. Lead every section on customer benefit, not just feature listing.
- Every CTA/action object must use only contact methods and URLs the user actually supplied — `tel:`, `https://wa.me/...`, `mailto:`, in-page anchors, or a real external link. If a needed action (e.g. online ordering) has no confirmed URL, use an explicit placeholder token and flag it in `missing_information`, never a guessed URL.
- If the business operates under an accuracy-sensitive policy (no reservations, walk-in only, no delivery, specific dietary/allergen claims, etc.), that policy must appear consistently everywhere it's relevant (hero, relevant detail section, FAQ) — never contradict it in another section.

## Output format

Output exactly one JSON code block. Top-level keys:

```text
project_meta, site_strategy, global_navigation, page_structure, footer,
mobile_conversion_elements, seo_content, content_rules_for_implementation,
image_requirements, missing_information
```

### project_meta
`project_name`, `website_type`, `domain` (if known), `business_name`, `business_name_secondary_language` (if applicable), `primary_language`, `secondary_language` (if applicable), `location`, `phone`, `price_range` or relevant pricing summary, `opening_hours` (structured by day-group), `service_options` (e.g. dine-in, online ordering, delivery, booking), `policy_notes` (e.g. reservation policy), `google_rating{rating, review_count}` if supplied, `social{handle, followers, posts}` if supplied, `primary_business_goals` (array, derived from the niche and what the user described).

### site_strategy
`positioning` (one clear sentence), `primary_value_proposition`, `primary_audience` (array), `customer_benefits` (array — lead with benefits to the visitor), `business_benefits_of_structure` (array — why this section order serves the business), `primary_conversion`, `secondary_conversion`, `tertiary_conversion` (if applicable).

### global_navigation
`type` (e.g. single-page anchor nav), `logo{text, href}`, `links[]` (`label`, `href`), `actions[]` (`label`, `href`, `action_type`, `priority`).

### page_structure
Ordered array of section objects. Each section object has:
- `id` (kebab-case)
- `section_type` (e.g. `hero`, `trust_indicators`, `featured_menu_items`, `customer_benefits`, `brand_story`, `digital_menu`, `service_showcase`, `image_gallery`, `social_proof`, `online_ordering` / `booking`, `location_and_hours`, `frequently_asked_questions`, `conversion_call_to_action` — pick types that fit the niche, do not force unrelated ones)
- `layout_mode`: one of `keep_layout` (existing section — content-only swap, coding agent must not touch structure/markup/styling), `replace_layout` (existing section — user approved a full layout replacement), or `new_section` (didn't exist before, purely additive). Omit only for a from-scratch build with no existing project.
- `layout{content_order[], desktop_structure, mobile_structure}` — structural description only, never visual styling. For `keep_layout` sections, describe the existing structure's actual shape (see Existing Layout Adaptation); for `replace_layout`/`new_section`, describe the new intended structure.
- `content{...}` — shape is free-form per section type, matched to what that section needs (headings, items with name/description/price, CTAs, trust stats, media placeholders with `recommended_subject` + `alt`, FAQ items, etc.)

Do not force every section type from the list above into every project — choose only what the niche and supplied content justify.

### footer
`layout{desktop_structure, mobile_structure}`, `brand{name, tagline, domain}`, `navigation[]`, relevant summary info (visit/contact details as applicable), `contact{...}`, `legal_links[]` (standard placeholders like Privacy Policy/Terms are fine as internal anchors), `copyright`.

### mobile_conversion_elements
`sticky_action_bar{enabled, actions[]}` when a persistent mobile CTA bar makes sense for this niche (e.g. directions + order/book); omit or set `enabled: false` if not applicable.

### seo_content
`title`, `meta_description`, `canonical_url` (if domain known), `primary_keywords[]`, and a schema.org-appropriate structured data block under `structured_data` (e.g. `LocalBusiness`/`Restaurant`/`ProfessionalService` type as fits the niche) with only fields backed by supplied facts.

### content_rules_for_implementation
`accuracy_rules[]` (explicit do-not-claim / must-stay-visible rules specific to this business), `conversion_rules[]` (where primary/secondary CTAs must appear), `content_tone[]`, `prohibited_tone[]`.

### image_requirements
`priority_images[]` (`placement`, `subject`, `purpose`), `image_content_rules[]` (e.g. use real business imagery only, no misrepresentative stock, alt text required, no critical text baked into images).

### missing_information
Array of `{field, status}` where `status` is one of `Required before launch`, `Required before publishing [X]`, `Recommended`, `Optional`. List every fact that would strengthen the page but wasn't supplied — real reviews, confirmed ordering/booking URLs, full current menu/price list, allergen data, secondary-language content, holiday hours, accessibility/parking info, etc.

## After output

If invoked standalone (not from inside `setup-website-project`), stop after the wrapped JSON prompt — do not proceed to build code, ask about styling, or start scaffolding a project unless the user explicitly asks next. If invoked from within `setup-website-project`, this output satisfies both the B4 Content JSON gate and the C1 Website Copy gate — hand control back to that workflow's approval-gate flow (present the JSON/summary, ask for approval, then proceed per the workflow's Stage Gate Rule).
