#!/usr/bin/env node
// Runs on every push (and before showing Hadi anything): cohesion checks + the audit Floor checks on the preview.
//   node preview-check.mjs --urls http://localhost:4321/,http://localhost:4321/services/x [--out private/audit-push] [--src src]
// Checks: overflow at 320/390/820/1440, console errors, focus order, reduced motion, raw hex colours, rhythm map, fluff budget.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const urls = arg('--urls'); if (!urls) { console.error('--urls required'); process.exit(2); }
let bad = 0;
const run = (label, args) => { const r = spawnSync('node', args, { stdio: 'inherit' }); if (r.status !== 0) { bad++; console.log(`>> FAILED: ${label}`); } };
run('cohesion', [join(here, 'check-cohesion.mjs'), 'all', '--src', arg('--src', 'src')]);
run('audit Floor checks', [join(here, 'audit-page.mjs'), '--urls', urls, '--out', arg('--out', 'private/audit-push'), '--views', arg('--views', 'desktop,tablet,phone'), '--states', '--sections', '--shots', ...(arg('--allow') ? ['--allow', arg('--allow')] : []), ...(arg('--banned') ? ['--banned', arg('--banned')] : [])]);
console.log(bad ? `PREVIEW CHECK FAILED (${bad})` : 'preview check passed'); process.exit(bad ? 1 : 0);
