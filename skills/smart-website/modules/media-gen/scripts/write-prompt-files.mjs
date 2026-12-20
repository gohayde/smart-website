#!/usr/bin/env node
// Mechanical templating: takes a batch JSON manifest (produced by the model per Step 4/4.5) and writes
// one standalone per-asset markdown file + the index README, per Step 5's fixed template. This script
// does NOT decide any prompt content — it only wraps already-decided JSON objects into the fixed file shape.
//
// Usage: node write-prompt-files.mjs --manifest <path-to-batch.json> --out docs/media-prompts
//
// Manifest shape (write this JSON file first, from the JSON objects already produced per Step 4/4.5):
// {
//   "lockedReferenceBullets": ["...", "..."],
//   "qualityBarLine": "Quality bar: professional commercial/editorial photography, not a graded phone/social-media clip...",
//   "assets": [
//     { "id": "...", "type": "image"|"video", "prompt": { ...full Step 4/4.5 JSON object... } }
//   ]
// }

import fs from "node:fs";
import path from "node:path";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : fallback;
}

const manifestPath = arg("manifest", null);
const outDir = arg("out", "docs/media-prompts");

if (!manifestPath || !fs.existsSync(manifestPath)) {
  console.error("[write-prompt-files] --manifest must point to an existing JSON file. See this script's header comment for the expected shape.");
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const { lockedReferenceBullets = [], qualityBarLine = "", assets = [] } = manifest;

if (assets.length === 0) {
  console.error("[write-prompt-files] manifest.assets is empty — nothing to write.");
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });

const today = new Date().toISOString().slice(0, 10);
const indexRows = [];

for (const asset of assets) {
  const { id, type, prompt } = asset;
  if (!id || !type || !prompt) {
    console.error(`[write-prompt-files] skipping malformed asset entry (needs id, type, prompt):`, JSON.stringify(asset).slice(0, 200));
    continue;
  }

  const lockedRefBlock = lockedReferenceBullets.map((b) => `- ${b}`).join("\n");

  const md = `# Media Prompt — ${id}

Generated ${today}. Asset type: ${type}. Save path: \`${prompt.save_path}\`.

## Locked reference (shared across this batch)

Extracted from \`${prompt.brand_source || "see prompt object"}\` — every asset generated in this batch must share this same real-world grounding and professional quality bar:

${lockedRefBlock}
- ${qualityBarLine}

## Prompt

\`\`\`json
${JSON.stringify(prompt, null, 2)}
\`\`\`

## Handoff instructions for the image/video-generation agent

1. Generate this ${type} strictly per the JSON prompt above — respect \`reconstruction_directive.keep_true\` as non-negotiable ground truth and \`reconstruction_directive.fully_rebuild\` as license to professionally improve on the source rather than merely regrade it.
2. Save the output directly to \`${prompt.save_path}\` (repo-relative to this project's root), overwriting whatever placeholder or prior asset currently exists there.
3. Confirm the saved file's resolution/format/aspect ratio matches \`output_notes\` and \`aspect_ratio\` above before considering this asset done.
4. **No further wiring step is needed.** The project's own code already references this exact path — do not edit any component/page code, do not rename the file, do not add a new import. Placing the file at \`${prompt.save_path}\` is the entire task for this asset.
5. If the generated result doesn't match the brief (wrong subject, still looks like the raw source, low resolution), regenerate against the same prompt rather than asking the user for a new spec — the prompt above is meant to be self-sufficient.
`;

  const filePath = path.join(outDir, `${id}.md`);
  fs.writeFileSync(filePath, md, "utf8");
  console.log(`[write-prompt-files] wrote: ${filePath}`);

  indexRows.push({ id, type, save_path: prompt.save_path, target: prompt.target || "" });
}

const readme = `# Media Prompts — Index

| id | asset type | save_path | description |
|---|---|---|---|
${indexRows.map((r) => `| ${r.id} | ${r.type} | \`${r.save_path}\` | ${r.target} |`).join("\n")}

This index is for human scanning only — it is never the authoritative source of any single prompt; that always lives in the per-asset \`.md\` file.
`;

fs.writeFileSync(path.join(outDir, "README.md"), readme, "utf8");
console.log(`[write-prompt-files] wrote index: ${path.join(outDir, "README.md")}`);
console.log(`[write-prompt-files] Done — ${indexRows.length} asset file(s) written to ${outDir}.`);
