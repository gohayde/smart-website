#!/usr/bin/env node
// Scaffolds Cloudflare Workers STATIC ASSETS config for an Astro static project (the /smart-website default stack).
// It never deploys. Usage: node setup-cloudflare.mjs --root <project-root> [--name <worker-name>] [--dir dist]
// Writes wrangler.jsonc (assets from the build folder, 404 handling, no server code) and adds scripts:
//   cf:preview  = astro build && wrangler dev      (local Workers runtime preview)
//   cf:deploy   = astro build && wrangler deploy   (ONLY run when Hadi says yes for that exact version)
// Old Next.js/OpenNext version: removed in 0.5.0 (see git history before 0.5.0).
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i !== -1 ? process.argv[i + 1] : d; };
const root = path.resolve(arg('root', process.cwd()));
const dir = arg('dir', 'dist');
const log = m => console.log(`[setup-cloudflare] ${m}`);
const pkgPath = path.join(root, 'package.json');
if (!fs.existsSync(pkgPath)) { console.error('[setup-cloudflare] no package.json at root. Aborting.'); process.exit(1); }
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
if (!deps.astro) { console.error('[setup-cloudflare] no `astro` dependency found. This script targets Astro static sites; check the declared Stack in AGENTS.md. Aborting.'); process.exit(1); }
const name = (arg('name', pkg.name || path.basename(root)) + '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');

const wranglerPath = path.join(root, 'wrangler.jsonc');
if (fs.existsSync(wranglerPath)) log('wrangler.jsonc already exists, left untouched');
else {
  fs.writeFileSync(wranglerPath, `{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "${name}",
  "compatibility_date": "${new Date().toISOString().slice(0, 10)}",
  "assets": {
    "directory": "./${dir}",
    "not_found_handling": "404-page"
  }
}
`);
  log('wrote wrangler.jsonc');
}
if (!deps.wrangler) { log('installing wrangler as a dev dependency...'); try { execSync('npm install --save-dev wrangler', { cwd: root, stdio: 'inherit' }); } catch { log('install failed; run: npm install --save-dev wrangler'); } }
pkg.scripts = { ...(pkg.scripts || {}), 'cf:preview': 'astro build && wrangler dev', 'cf:deploy': 'astro build && wrangler deploy' };
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
log('added cf:preview and cf:deploy scripts');
console.log(`[setup-cloudflare] done. Preview: npm run cf:preview. Deploy is NOT run by this script; only with Hadi's yes for that exact version.`);
