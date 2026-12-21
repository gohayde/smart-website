# Content JSON prompt (phase 4, and base lane step 4)

Source: a community video prompt ("1-hour website" series; we ignore its speed goal) (https://youtu.be/jUILJhUs3uw), adapted to our rules. The idea is Hadi's GHL "Custom Values" idea: the page is a layout of named slots, and one JSON file fills them. No styling lives in the JSON.

When to use: after `brief.md`, `COMPETITORS.md` and the style sheet exist (phases 2 and 3), and before the section map is written. Run it once per page in `SITEMAP.json` (Home, one page per service, About, Contact), plus once for `content/site.json`. Hadi never reads the JSON. He only approves the visual later.

## Original prompt (the base)
> Create me a landing page. Focus on all the benefits that brings to a business. Decide based on the niche of the landing page which structure is the best. Do not include any styling. Do not use any emojis. I only need the JSON for page content and layout. Give me the full website structure with content as JSON format.

## Our adapted prompt (copy this, fill the braces)
```
You are writing the content JSON for ONE page of a local-business website.

Inputs (read them, do not ask me):
- brief.md, docs/onboarding.json, private/COMPETITORS.md, SITEMAP.json, DESIGN.md (fonts and tone only)
- This page: {slug}, target keyword: {keyword}, main action: {Book your visit | Get your free quote | ...}
- Niche: {niche}

Task:
1. First list every real benefit this business brings its customers: what they gain, in their words, backed by a real fact from the inputs. Lead the page with benefits, not with a list of features.
2. Decide the best section structure for this niche and this page type. Use the competitors file to see what the niche needs and what they do badly. Do not copy a generic landing page order.
3. Write the full page as JSON: structure (ordered sections with ids and types) and the content of every section.

Hard rules:
- No styling of any kind: no colours, fonts, sizes, spacing, classes, CSS, or layout pixel values. Only content and structure.
- No emojis.
- Benefit-led copy in ordinary words (see references/copy-rules.md). Headline max 8 words, sub line max 22, button max 4 words.
- Never invent reviews, ratings, prices, awards, credentials, guarantees or numbers. If a fact is missing, set the field to null and add it to "missing_facts". Regulated trades: follow local ad rules, no outcome claims.
- One page per service: if this is a service page, it covers that one service only (keyword H1, short intro, real sub-services, why choose us, areas served, local FAQs for real questions only).
- Every CTA text is a marketing action ("Book your visit", "Get your free quote", "Claim your discount"). Never the channel name ("WhatsApp", "Call", "Click here"). The destination goes in "cta.action" (one of whatsapp, tel, form, link) with "cta.target"; the adapter handles it.
- Forms: describe them as a list of questions, one per step, with a progress bar and an inline thank-you message. Never a multi-field single screen and never a thank-you page. Book Now uses action "whatsapp" and "prefill_from" lists the form question ids to put in the chat message.
- Add "slot" names (snake_case, stable) on every field that a template could fill, so the same structure can be reused as a base.
- Output valid JSON only, no prose before or after.

Output shape:
{
  "page": { "slug": "", "type": "home|service|about|contact|legal", "keyword": "", "main_action": "" },
  "benefits": [ { "benefit": "", "proof_fact": "", "source": "" } ],
  "seo": { "title": "", "meta_description": "", "h1": "", "schema_facts": {} },
  "sections": [
    { "id": "", "type": "hero|benefits|services|process|proof|team|areas|faq|form|cta|...", "why_here": "one line",
      "content": { "headline": "", "sub": "", "items": [], "cta": { "text": "", "action": "", "target": "", "prefill_from": [] } },
      "slots": [ "hero_headline", "hero_sub" ],
      "images": [ { "slot": "", "needs": "what it must show", "alt": "", "real_photo_available": false } ] }
  ],
  "form": { "id": "", "steps": [ { "id": "", "question": "", "type": "text|choice|phone|date", "required": true } ], "progress_bar": true, "thank_you_inline": "" },
  "missing_facts": []
}
```

## How it plugs into the phases
1. **Phase 4, step 3** (standard lane): run the prompt per page. Save to `content/<slug>.json`, shared facts once in `content/site.json`. Combine with `modules/website-pass`, which already holds the field-level recipe. If the two differ, `SKILL.md` and `copy-rules.md` win.
2. **Base lane, step 4:** run the same prompt in slot-fill mode: output strictly against `slots.schema.json` (the "slots" lists must match the schema names), then `node scripts/validate-slots.mjs`. The base keeps its own section order; the prompt picks which sections are on or off and fills them.
3. **Section map:** `SECTION-MAP.json` takes the `sections[].id` and `type` from this JSON and maps each to a component and variant. Content decides the sections; the reference or base decides the layout.
4. **Self-check before saving** (the agent runs it, not Hadi): valid JSON; no style keys (`color`, `font`, `px`, `class`, `style`); no emoji; every CTA text is an action and not a channel word; every form is stepwise with a progress bar and inline thank-you; no invented numbers; `missing_facts` is written to `private/` and researched or flagged in the handoff.
5. **Gate:** `node scripts/gate.mjs done 4` stays the hard stop. Phase 5 cannot start until every page has valid content and a section map row. Log the run in `WORKFLOW.md`.
