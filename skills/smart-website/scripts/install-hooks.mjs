#!/usr/bin/env node
// Puts the gates at the doors. Why: v0.4.0 gates only ran when the agent chose to run them, so a build or push could skip them
// (Rambrij built and pushed with gate 5 unlogged). This copies the gate scripts into the project and wires three doors:
//   - git pre-push hook:      node .smart-website/gate.mjs guard push   (refuses pushes of src/, public/, content/ before the build gate is open)
//   - npm "prebuild" script:  node .smart-website/gate.mjs guard build  (npm run build stops while gates 0 to 5 are not verified)
//   - merge:                  node .smart-website/gate.mjs guard merge  (run by council-gate.mjs merge and by CI; needs every gate to 8 verified, no backfill)
// Run once per project, from the project root: node <skill>/scripts/install-hooks.mjs   (safe to re-run; it overwrites its own files only)
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync, readdirSync, realpathSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)); const dest = '.smart-website';
mkdirSync(dest, { recursive: true });
const sameDir = (() => {
  const ra = (() => { try { return realpathSync(HERE); } catch { return resolve(HERE); } })();
  const rb = (() => { try { return realpathSync(dest); } catch { return resolve(dest); } })();
  return process.platform === 'win32' ? ra.toLowerCase() === rb.toLowerCase() : ra === rb;
})();
if (!sameDir) {
  for (const f of readdirSync(HERE).filter(f => f.endsWith('.mjs'))) cpSync(join(HERE, f), join(dest, f));
  for (const ref of ['claims-vocab.json', 'claims-vocab-health.json', 'looks.json', 'builds-registry.json']) {
    if (existsSync(join(HERE, '..', 'references', ref))) cpSync(join(HERE, '..', 'references', ref), join(dest, ref));
  }
}
{ let v = 'unknown'; for (const f of [join(HERE, '..', '..', '..', '.claude-plugin', 'plugin.json'), join(HERE, 'VERSION.json')]) { try { v = JSON.parse(readFileSync(f, 'utf8')).version; break; } catch {} } writeFileSync(join(dest, 'VERSION.json'), JSON.stringify({ version: v }) + '\n'); }
const out = [sameDir ? `scripts already in ${dest}/ (re-wiring hooks and package.json)` : `copied the scripts to ${dest}/ (commit this folder so CI and the hooks use the same version)`];
const gp = spawnSync('git', ['rev-parse', '--git-path', 'hooks'], { encoding: 'utf8' });
if (gp.status === 0) { const hd = resolve(gp.stdout.trim()); mkdirSync(hd, { recursive: true }); const hf = join(hd, 'pre-push'); const line = 'node .smart-website/gate.mjs guard push || exit 1\n'; const old = existsSync(hf) ? readFileSync(hf, 'utf8') : '#!/bin/sh\n'; if (!old.includes('smart-website/gate.mjs guard push')) writeFileSync(hf, old.replace(/\n?$/, '\n') + line); try { chmodSync(hf, 0o755); } catch {} out.push('pre-push hook in ' + hd + ' (kept any existing hook lines)'); } else out.push('not a git repository: hook not installed (run git init first)');
if (existsSync('package.json')) { const pk = JSON.parse(readFileSync('package.json', 'utf8')); pk.scripts = pk.scripts || {}; const pb = 'node .smart-website/gate.mjs guard build'; pk.scripts.prebuild = pk.scripts.prebuild && !pk.scripts.prebuild.includes('gate.mjs guard build') ? pb + ' && ' + pk.scripts.prebuild : pb; pk.scripts['gate:merge'] = 'node .smart-website/gate.mjs guard merge'; writeFileSync('package.json', JSON.stringify(pk, null, 2) + '\n'); out.push('added "prebuild" and "gate:merge" scripts to package.json'); } else out.push('no package.json yet: run install-hooks.mjs again after the project is scaffolded (phase 6) so `npm run build` is guarded');
console.log(out.join('\n'));
