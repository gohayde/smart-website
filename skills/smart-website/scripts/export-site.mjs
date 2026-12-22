#!/usr/bin/env node
// Cuts the export record. Why: gate 8 only checked that private/EXPORT.json had an id and some "pass" words, so a stale or hand-typed file passed, and Hadi's
// approval was not tied to the build he looked at. This script hashes the real build output and records the commit it came from. Gate 8 re-hashes it,
// gate 9 stores the digest next to Hadi's yes, and the release door refuses anything else.
//   node export-site.mjs                              hash the build output, refuse if the source is not committed, write private/EXPORT.json
//   node export-site.mjs --check checker=pass --check lighthouse=pass ...   also record check results for THIS digest (they reset when the digest changes)
//   node export-site.mjs --verify                     compare the build output now with private/EXPORT.json (use this in CI before the release)
import { existsSync, readFileSync, writeFileSync, mkdirSync, statSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { buildDirName, digestDir, gitHead, dirtySource, sameShip } from './export-lib.mjs';
const argv = process.argv.slice(2); const OUT = 'private/EXPORT.json';
const checks = argv.flatMap((a, i) => a === '--check' && argv[i + 1] ? [argv[i + 1]] : []);
const jr = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
const bd = buildDirName(); const now = digestDir(bd);
if (!now || !now.files) { console.log(`EXPORT REFUSED\n- no build output in ${bd}/ (run the build first)`); process.exit(1); }
const old = jr(OUT);
if (argv.includes('--verify')) {
  const bad = []; if (!old || !old.digest) bad.push(`${OUT} has no digest: run export-site.mjs`); else if (old.digest !== now.digest) bad.push(`the build output in ${bd}/ is not the export that was checked and approved (digest ${now.digest.slice(0, 12)} now, ${old.digest.slice(0, 12)} recorded)`);
  const head = gitHead(); if (old && old.commit && head && !sameShip(old.commit, head)) bad.push(`HEAD is ${head.slice(0, 10)} but the export was cut from ${old.commit.slice(0, 10)}`);
  if (bad.length) { console.log('EXPORT VERIFY FAIL\n- ' + bad.join('\n- ')); process.exit(1); } console.log(`export verified: ${now.digest.slice(0, 12)} (${now.files} files, commit ${(old.commit || 'no-git').slice(0, 10)})`); process.exit(0);
}
const dirty = dirtySource(bd); if (dirty && dirty.length) { console.log(`EXPORT REFUSED\n- source is not committed (${dirty.slice(0, 4).join(', ')}${dirty.length > 4 ? ', ...' : ''}); commit first so the export names a commit`); process.exit(1); }
// The build must be newer than the source it came from: a build older than a committed source file is a stale build wearing today's commit.
{ const lf = spawnSync('git', ['ls-files'], { encoding: 'utf8' }); if (lf.status === 0) { const bn = lf.stdout.split('\n').filter(f => f && !(bd !== '.' && (f === bd || f.startsWith(bd + '/'))) && !/^(private|\.smart-website|node_modules)\//.test(f) && !/^(WORKFLOW|HANDOFF)\.md$|^docs\/HANDOFF-MESSAGE\.md$/.test(f)); let newest = 0, nf = ''; for (const f of bn) { try { const m = statSync(f).mtimeMs; if (m > newest) { newest = m; nf = f; } } catch {} } let built = 0; const walk = d => { for (const f of readdirSync(d)) { const q = d + '/' + f; const st = statSync(q); if (st.isDirectory()) { if (f !== 'node_modules' && f !== '.git') walk(q); } else if (/\.html$/i.test(f) && st.mtimeMs > built) built = st.mtimeMs; } }; walk(bd); if (newest > built + 1000) { console.log(`EXPORT REFUSED\n- the build in ${bd}/ is older than ${nf}; build again from the committed source, then cut the export`); process.exit(1); } } }
const keep = old && old.digest === now.digest ? (old.checks || {}) : {}; for (const c of checks) { const [k, v] = c.split('='); if (k && v) keep[k] = v; }
const rec = { id: now.digest.slice(0, 12), digest: now.digest, commit: gitHead() || 'no-git', buildDir: bd, files: now.files, routes: now.routes, builtAt: new Date().toISOString(), checks: keep };
mkdirSync('private', { recursive: true }); writeFileSync(OUT, JSON.stringify(rec, null, 2) + '\n');
console.log(`export ${rec.id} written: ${now.files} files, ${now.routes.length} page(s), commit ${rec.commit.slice(0, 10)}; checks recorded: ${Object.keys(keep).join(', ') || 'none yet'}`);
