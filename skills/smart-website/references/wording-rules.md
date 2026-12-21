# Wording rules (UI words)

Checked by `scripts/lint-tokens.mjs` on `content/*.json` and markup.
- Footer and nav: "Quick links", never "Pages". Group headings are short nouns ("Conditions", "Treatments", "Contact").
- Buttons and links: a marketing action ("Book your visit", "Get your free quote", "Claim your discount"). Never "Click here", "Submit", "Read more", "Learn more" alone, or a channel name ("WhatsApp", "Call", "Email").
- Forms: "Send", "Next", "Back" are fine; the final step says what happens next ("Send my details").
- One underline and heading-rule style for the whole site, defined once as a token (`--rule-width`, `--rule-style`, `--link-underline`).
- Never "Pages", "Lorem", "TBD", placeholder names, or another client's words.
- Footer closes with the business name set very large in the display font, with no divider after it.
