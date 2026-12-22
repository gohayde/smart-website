# Regulated trades (medical, dental, legal, financial)

The health and clinic claim words (conditions, treatments) live in `claims-vocab-health.json` and load only when `SCOPE.md` names a health or regulated trade; the general brief check carries no clinic or city wording. Insurance, credentials and regulator rows of `check-content.mjs` are asked only for such a trade.

**Rule zero: never state a regulation from memory.** On the Rambrij build we wrongly said Dubai's health authority bans patient testimonials. Before any rule goes into a brief, a section, a page or a message to Hadi: find the official text (the regulator's own site), read the exact wording, and write the rule, the source link, the date read and the issue date in `SCOPE.md` under "Rules checked". If the official page cannot be opened, say so, mark the rule "unverified", and keep the section off the page until it is verified.

## Dubai healthcare advertising (DHA), status when written (2026-12-21)
Sources read: a 2026 summary of the DHA circular "Standards for Medical Advertisement Content on Social Media" (circular CIR-2026-00000144, 17 August 2026; summary at grolynk.com/insights/dha-advertising-rules-clinics), and the Lexis Middle East record of the earlier DHA standard (issued 3 Aug 2022; full text behind a login). **The official DHA page did not open from the build environment (404), so every line below is "secondary source, verify on dha.gov.ae before launch".**
- Patient testimonials, photos and videos are **allowed with written consent**: written consent is required before any patient's picture, video or statement is used; separate parental consent under 18; consent covers the agreed purpose and period; patient identity is not disclosed beyond that.
- No absolute claims ("the best", "100%", "no side effects"); treatment risks must be shown.
- Publishing health promotion without DHA authorisation is listed as a violation (a fine of AED 2,000 is reported for advertising a facility's services without approval). Check whether the client needs an ad permit before launch and put it in "Needs you".
- The rules apply to DHA-licensed facilities and professionals in Dubai. A personal doctor brand site counts if the doctor is licensed there.

## Defaults for every regulated site (until a verified rule says otherwise)
- No superlatives, outcome promises, cures, comparisons with other clinics, or "specialist" unless the credential is earned and shown.
- No invented numbers: ratings, patient counts, years, success rates need a source on file.
- Reviews follow `references/reviews-pattern.md`: data file with `consent: true` per entry, hidden when empty, sample mode in previews only, no rating schema.
- Before and after pictures: only with written consent, and only if the verified rule allows them.
- Add the regulator's required disclosures (licence number, permit number) to the footer as soon as the client supplies them; never invent one.

## How to add a new trade or country
Create a section here with: regulator, official URL, the exact rule text or a faithful quote, the date read, and what the site may and may not show.

The brief check (`scripts/check-brief.mjs`) also scans for outcome promises ("cured", "fixed", "guaranteed") and unearned superlatives ("best", "leading", "#1"); either fails until the copy is fixed or Hadi approves it by card.
