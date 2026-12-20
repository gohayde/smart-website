#!/usr/bin/env node
// Writes the short tool-adapter stub files that all point back to AGENTS.md.
// Mechanical templating only — AGENTS.md's real content (business summary, sitemap, etc.) is NOT written by this script.
//
// Usage: node scaffold-adapter-files.mjs --root <project-root> [--project-name "Business Name"]

import fs from "node:fs";
import path from "node:path";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : fallback;
}

const root = path.resolve(arg("root", process.cwd()));
const projectName = arg("project-name", path.basename(root));

function log(msg) {
  console.log(`[scaffold-adapter-files] ${msg}`);
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeIfMissing(relPath, content) {
  const full = path.join(root, relPath);
  if (fs.existsSync(full)) {
    log(`skipped (already exists): ${relPath}`);
    return;
  }
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, content, "utf8");
  log(`wrote: ${relPath}`);
}

if (!fs.existsSync(path.join(root, "AGENTS.md"))) {
  console.error("[scaffold-adapter-files] AGENTS.md does not exist yet at project root. Write AGENTS.md's real content first — this script only creates the short pointer stubs, not the source of truth itself.");
  process.exit(1);
}

const claudeMd = `# ${projectName}

This project's operating instructions live in [AGENTS.md](./AGENTS.md) and \`docs/\`. Read those first — this file is a pointer, not a duplicate.
`;

const windsurfRules = `# ${projectName}

Operating instructions live in AGENTS.md and docs/. Read those first — this file is a pointer, not a duplicate.
`;

const cursorRules = `---
description: Pointer to this project's real instructions
---

Operating instructions for this project live in [AGENTS.md](../AGENTS.md) and \`docs/\`. Read those first — this file is a pointer, not a duplicate.
`;

const antigravityRules = `# ${projectName}

Operating instructions live in AGENTS.md and docs/. Read those first — this file is a pointer, not a duplicate.
`;

writeIfMissing("CLAUDE.md", claudeMd);
writeIfMissing(".windsurfrules", windsurfRules);
writeIfMissing(".cursor/rules/project.mdc", cursorRules);
writeIfMissing(".antigravity/rules.md", antigravityRules);

log("Done. Adapter stubs point to AGENTS.md — edit AGENTS.md itself for real instruction content, never these stubs.");
