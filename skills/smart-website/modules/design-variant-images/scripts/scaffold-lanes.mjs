#!/usr/bin/env node
// Mechanical folder/skeleton scaffolding for the four-lane output structure.
// Creates the fixed directory layout and pre-filled NOTES.md/COMPARISON.md skeletons —
// the actual image generation and prompt writing still happens per-lane by the model.
//
// Usage: node scaffold-lanes.mjs --out <outputFolder> [--section hero]

import fs from "node:fs";
import path from "node:path";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : fallback;
}

const outputFolder = arg("out", null);
const section = arg("section", "hero");

if (!outputFolder) {
  console.error("[scaffold-lanes] --out <outputFolder> is required.");
  process.exit(1);
}

const lanes = [
  { dir: "01-raw-gpt-image", method: "Raw GPT Image", desc: "Direct visual interpretation of the brief, no design-skill framing." },
  { dir: "02-impeccable-shape-image", method: "Impeccable Shape Image", desc: "`impeccable shape` used as the design-planning lens, image-only." },
  { dir: "03-image-to-code-image", method: "Image-To-Code Image", desc: "`image-to-code` skill used as an image-first visual lens only." },
  { dir: "04-imagegen-frontend-web", method: "Imagegen Frontend Web", desc: "`imagegen-frontend-web` skill used as the art-direction lens." },
];

const designFileName = section === "hero" ? "hero-design.png" : `${section}-design.png`;

for (const lane of lanes) {
  const laneDir = path.join(outputFolder, lane.dir);
  fs.mkdirSync(laneDir, { recursive: true });

  const notesPath = path.join(laneDir, "NOTES.md");
  if (!fs.existsSync(notesPath)) {
    const notesSkeleton = `# ${lane.method} — Notes

**Method used:** ${lane.desc}

**Prompt (or summary):**
<!-- fill in -->

**What this lane is trying to test:**
<!-- fill in -->

**Strengths:**
<!-- fill in -->

**Tradeoffs:**
<!-- fill in -->

**Truthfulness / production risks:**
<!-- fill in -->

**Suitable as a future build reference:** <!-- yes/no + why -->
`;
    fs.writeFileSync(notesPath, notesSkeleton, "utf8");
  }
  console.log(`[scaffold-lanes] ensured: ${laneDir}/ (expects ${designFileName} + inspiration-reference.png + NOTES.md)`);
}

const comparisonPath = path.join(outputFolder, "COMPARISON.md");
if (!fs.existsSync(comparisonPath)) {
  const comparisonSkeleton = `# Design Variant Comparison — ${section}

Compare the four lanes on the criteria that fit this section:

1. Premium feel
2. Fit for niche/location
3. Brand color fit
4. Header simplicity, if a header appears
5. Required composition elements
6. CTA or widget quality
7. Future build practicality
8. Risk of looking generic

| Criterion | 01 Raw GPT | 02 Impeccable Shape | 03 Image-To-Code | 04 Imagegen Frontend Web |
|---|---|---|---|---|
| Premium feel | | | | |
| Fit for niche/location | | | | |
| Brand color fit | | | | |
| Header simplicity | | | | |
| Required composition elements | | | | |
| CTA/widget quality | | | | |
| Future build practicality | | | | |
| Risk of looking generic | | | | |

See \`LABELED-DESIGN-COMPARISON.png\` for the labeled image sheet.
`;
  fs.writeFileSync(comparisonPath, comparisonSkeleton, "utf8");
  console.log(`[scaffold-lanes] wrote: ${comparisonPath}`);
}

console.log(`[scaffold-lanes] Done. Four lane folders + skeleton NOTES.md/COMPARISON.md ready under ${outputFolder}. Generate each lane's image + inspiration-reference.png, fill in the notes, then build LABELED-DESIGN-COMPARISON.png.`);
