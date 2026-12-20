#!/usr/bin/env node
// Mechanical inventory sweep: walks the project's real image/video asset folder and cross-references
// it against what the codebase's components actually reference, so the model doesn't have to do this
// filesystem+grep walk manually via dozens of tool calls before Step 1 confirmation.
//
// This script does NOT decide what's "missing" from a design perspective — it only reports what asset
// paths exist on disk vs. what paths are referenced in code. The model still reads DESIGN.md/CONTEXT.md
// and the component tree to judge which of those referenced-but-missing paths actually need real imagery.
//
// Usage: node scan-media-inventory.mjs --root <project-root> [--assets-dir public/images] [--src-dir src]

import fs from "node:fs";
import path from "node:path";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : fallback;
}

const root = path.resolve(arg("root", process.cwd()));
const IMAGE_EXT = /\.(png|jpe?g|webp|avif|gif|svg)$/i;
const VIDEO_EXT = /\.(mp4|webm|mov)$/i;
const CODE_EXT = /\.(tsx?|jsx?|mdx?)$/i;

function walk(dir, filterFn, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next" || entry.name === ".git" || entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, filterFn, out);
    } else if (filterFn(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

// 1. Detect the actual asset folder convention rather than assuming public/images
let assetsDir = arg("assets-dir", null);
if (!assetsDir) {
  const candidates = ["public/images", "public/media", "public/assets", "public", "assets", "static"];
  for (const c of candidates) {
    if (fs.existsSync(path.join(root, c))) {
      assetsDir = c;
      break;
    }
  }
  assetsDir = assetsDir || "public";
}
const assetsFull = path.join(root, assetsDir);

// 2. Inventory real assets on disk
const realImages = walk(assetsFull, (n) => IMAGE_EXT.test(n)).map((p) => path.relative(root, p).replace(/\\/g, "/"));
const realVideos = walk(assetsFull, (n) => VIDEO_EXT.test(n)).map((p) => path.relative(root, p).replace(/\\/g, "/"));

// 3. Find all asset-path-like string literals referenced in code
const srcDir = arg("src-dir", fs.existsSync(path.join(root, "src")) ? "src" : "app");
const codeFiles = walk(path.join(root, srcDir), (n) => CODE_EXT.test(n));
const referencedPaths = new Set();
const pathLiteralRe = /["'`](\/[^"'`\s]+\.(?:png|jpe?g|webp|avif|gif|svg|mp4|webm|mov))["'`]/gi;

for (const file of codeFiles) {
  const content = fs.readFileSync(file, "utf8");
  let m;
  while ((m = pathLiteralRe.exec(content))) {
    referencedPaths.add(m[1].replace(/^\//, ""));
  }
}

// 4. Cross-reference: referenced paths that don't exist on disk = real gaps
const allRealRel = new Set([...realImages, ...realVideos].map((p) => p.replace(new RegExp(`^${assetsDir}/`), "").replace("public/", "")));
const missing = [];
for (const ref of referencedPaths) {
  const normalizedRef = ref.replace(/^public\//, "");
  const existsOnDisk = [...realImages, ...realVideos].some((real) => real.endsWith(normalizedRef) || real.includes(normalizedRef));
  if (!existsOnDisk) {
    missing.push(ref);
  }
}

// 5. Report
console.log(JSON.stringify({
  assetsDir,
  srcDir,
  realImageCount: realImages.length,
  realVideoCount: realVideos.length,
  realImages,
  realVideos,
  referencedInCodeCount: referencedPaths.size,
  referencedButMissingFromDisk: missing.sort(),
}, null, 2));
