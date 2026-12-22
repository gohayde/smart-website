# Reviews pattern (built into every site that shows reviews)

Why: reviews are the most trusted section and the most dangerous one. Invented or unconsented testimonials break platform and local ad rules and hurt the client.

- **Data file:** `content/reviews.json`, an array. Each item: `id`, `name` (as the person agreed to show it), `type` (`text` or `video`), `quote` or `video_url`, `source` (Google, Facebook, direct), `date`, `consent` (`yes` only with written consent on file, `asked` or `no` otherwise; keep proof in `private/`; an old `true` means `yes`), `featured`.
- **Consent flag:** an item without `consent: yes` is never rendered on a production export.
- **Hidden when empty:** if fewer than the minimum real, consented items exist (default 3 for a section, 1 for a strip), the whole section is removed from the page and the nav, not shown empty.
- **Sample mode, previews only:** `PREVIEW_SAMPLE_REVIEWS=1` may fill the section with clearly marked sample cards so Hadi can judge the layout. Sample items carry `sample: true`, show a visible "Sample, not real" tag, and the export check fails if any survive in a production export.
- **Layout:** one video card plus text cards uses the shared card component; a Google rating line only with a real, linked source.
- **No ratings schema.** Do not emit `AggregateRating` or `Review` structured data unless the platform's rules allow it for this business type and the figures are real and visible on the page. Default: none.
- **Regulated trades (medical, dental, legal, financial):** read the real rule text before building (search the regulator's current page and note the link in `SCOPE.md`). Example: DHA (Dubai) allows testimonials with written patient consent; no outcome promises, no before and after claims. If unsure, hide the section and say so in the handoff.

## Pulling real reviews (0.6.0)
When Hadi chooses, read reviews from the client's own public profile (Google Business, for example) and quote them word for word. No outcome claims added, none reworded. Show the rating and the count only as read from the source, with the date read; never rounded up. Record each review's consent status (`consent: yes | asked | no`) in `content/reviews.json`; a review without consent is hidden, not removed.
