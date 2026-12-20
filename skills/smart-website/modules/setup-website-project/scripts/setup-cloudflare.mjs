#!/usr/bin/env node
// Scaffolds Cloudflare Workers deployment config for a Next.js App Router project.
// Mechanical steps only — no judgment calls. Run once per project during D) Refinement -> Cloudflare Deployment Setup.
//
// Usage: node setup-cloudflare.mjs --root <project-root> --slug <project-slug>

import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : fallback;
}

const root = path.resolve(arg("root", process.cwd()));
const slug = arg("slug", path.basename(root).toLowerCase().replace(/[^a-z0-9-]+/g, "-"));

function log(msg) {
  console.log(`[setup-cloudflare] ${msg}`);
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeFileIfChanged(file, content) {
  const existing = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
  if (existing === content) {
    log(`unchanged: ${path.relative(root, file)}`);
    return false;
  }
  fs.writeFileSync(file, content, "utf8");
  log(`wrote: ${path.relative(root, file)}`);
  return true;
}

// 1. Guard: must be a Next.js project
const pkgPath = path.join(root, "package.json");
if (!fs.existsSync(pkgPath)) {
  console.error("[setup-cloudflare] No package.json found at project root. Aborting.");
  process.exit(1);
}
const pkg = readJson(pkgPath);
const isNext = pkg.dependencies?.next || pkg.devDependencies?.next;
if (!isNext) {
  console.error("[setup-cloudflare] No `next` dependency found — this script only targets Next.js App Router projects. Aborting.");
  process.exit(1);
}

// 2. Skip if already wired up
const wranglerPath = path.join(root, "wrangler.jsonc");
const openNextPath = path.join(root, "open-next.config.ts");
if (fs.existsSync(wranglerPath) && fs.existsSync(openNextPath)) {
  log("wrangler.jsonc and open-next.config.ts already exist. Skipping scaffold (already done).");
  process.exit(0);
}

// 3. Remove stray wrangler.toml if present
const tomlPath = path.join(root, "wrangler.toml");
if (fs.existsSync(tomlPath)) {
  fs.unlinkSync(tomlPath);
  log("removed stray wrangler.toml (wrangler.jsonc is the only config this project should have)");
}

// 4. Install adapter as dev dependency
log("installing @opennextjs/cloudflare and wrangler as dev dependencies...");
try {
  execSync("npm install --save-dev @opennextjs/cloudflare wrangler", { cwd: root, stdio: "inherit" });
} catch (e) {
  console.error("[setup-cloudflare] npm install failed:", e.message);
  process.exit(1);
}

// 5. Write open-next.config.ts
const openNextConfig = `import { defineCloudflareConfig } from '@opennextjs/cloudflare';

export default defineCloudflareConfig();
`;
writeFileIfChanged(openNextPath, openNextConfig);

// 6. Write wrangler.jsonc
const today = new Date().toISOString().slice(0, 10);
const wranglerConfig = `{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "${slug}",
  "main": ".open-next/worker.js",
  "compatibility_date": "${today}",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "directory": ".open-next/assets",
    "binding": "ASSETS"
  }
}
`;
writeFileIfChanged(wranglerPath, wranglerConfig);

// 7. Patch package.json scripts
pkg.scripts = pkg.scripts || {};
const scriptsToAdd = {
  "cf:build": "opennextjs-cloudflare build",
  "cf:preview": "opennextjs-cloudflare preview",
  "cf:deploy": "opennextjs-cloudflare build && opennextjs-cloudflare deploy",
};
let scriptsChanged = false;
for (const [k, v] of Object.entries(scriptsToAdd)) {
  if (pkg.scripts[k] !== v) {
    pkg.scripts[k] = v;
    scriptsChanged = true;
  }
}
if (scriptsChanged) {
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n", "utf8");
  log("added cf:build / cf:preview / cf:deploy scripts to package.json");
} else {
  log("package.json scripts already present");
}

// 8. Add .open-next/ to .gitignore
const gitignorePath = path.join(root, ".gitignore");
let gitignore = fs.existsSync(gitignorePath) ? fs.readFileSync(gitignorePath, "utf8") : "";
const linesToEnsure = [".open-next/", ".wrangler/"];
let gitignoreChanged = false;
for (const line of linesToEnsure) {
  if (!gitignore.split("\n").some((l) => l.trim() === line)) {
    gitignore += (gitignore.endsWith("\n") || gitignore === "" ? "" : "\n") + line + "\n";
    gitignoreChanged = true;
  }
}
if (gitignoreChanged) {
  fs.writeFileSync(gitignorePath, gitignore, "utf8");
  log("ensured .open-next/ and .wrangler/ are in .gitignore");
}

// 9. Verify build locally
log("running local build verification: npx opennextjs-cloudflare build ...");
try {
  execSync("npx opennextjs-cloudflare build", { cwd: root, stdio: "inherit" });
  log("build verification succeeded — .open-next/worker.js should now exist.");
} catch (e) {
  console.error("[setup-cloudflare] Build verification FAILED. Fix the error above before pushing.");
  process.exit(1);
}

// 10. Report dashboard settings
console.log("\n[setup-cloudflare] Done. Paste these into the Cloudflare Workers Git-integration build screen:");
console.log(`  Build command:  npm run build && npx opennextjs-cloudflare build`);
console.log(`  Deploy command: npx wrangler deploy`);
