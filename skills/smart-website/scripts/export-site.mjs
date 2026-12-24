#!/usr/bin/env node
// Cuts the export artifact from a CLEAN checkout of HEAD and records its digest in private/EXPORT.json.
// Why: hashing dist/ let a stale or uncommitted build wear HEAD's commit, and caller-supplied checks were not tied to a digest.
// Cutting an export now: (a) refuses an uncommitted source, (b) checks out HEAD in a clean temp worktree (node_modules linked from the
// project, .smart-website comes from the checkout), (c) builds there with CI=1, (d) copies the build output to private/export/, and
// (e) writes digest of private/export/, commit, routes and builtAt to private/EXPORT.json.
// Check results (--check name=pass) store the digest they were run against; any check for another digest is ignored.
//   node export-site.mjs                              cut a fresh export from HEAD into private/export/ and write private/EXPORT.json
//   node export-site.mjs --serve [port]               serve the verified private/export/ artifact so checks run against it (not dist/)
//   node export-site.mjs --record-checks --check checker=pass --check lighthouse=pass ...  record checks against the current private/export/ digest
//   node export-site.mjs --check name=pass            cut (if needed) and record check results tied to the export digest
//   node export-site.mjs --verify                     compare private/export/ now with private/EXPORT.json and HEAD (CI / release check)
import { existsSync, readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, mkdtempSync, symlinkSync, rmdirSync, unlinkSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve, extname } from 'node:path';
import { EXPORT_DIR, SKIP_TOP, buildDirName, stackName, buildCmdFromAgents, digestDir, gitHead, dirtySource, sameShip } from './export-lib.mjs';

const argv = process.argv.slice(2);
const OUT = 'private/EXPORT.json';
const flag = (n, d) => { const i = argv.indexOf(n); return i > -1 && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const checks = argv.flatMap((a, i) => a === '--check' && argv[i + 1] ? [argv[i + 1]] : []);
const jr = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
const die = (msg, head = 'EXPORT REFUSED') => { console.log(`${head}\n- ${msg}`); process.exit(1); };

// Keep only check objects whose digest matches targetDigest.
function validChecksFor(checksObj, targetDigest) {
  const out = {};
  if (!checksObj || typeof checksObj !== 'object') return out;
  for (const [k, v] of Object.entries(checksObj)) {
    if (v && typeof v === 'object' && v.digest === targetDigest && v.status) out[k] = v;
  }
  return out;
}

// Parse `--check name=pass` or `--check name=pass@<digest>` (or `--digest <digest>`). A check for another digest is ignored.
function applyChecks(keep, rawChecks, currentDigest, flagDigest) {
  const ignored = [];
  for (const raw of rawChecks) {
    const eq = raw.indexOf('=');
    if (eq < 1) continue;
    const k = raw.slice(0, eq).trim();
    const rest = raw.slice(eq + 1).trim();
    if (!k || !rest) continue;
    const atIdx = rest.indexOf('@');
    const status = (atIdx > -1 ? rest.slice(0, atIdx) : rest).trim();
    const forDigest = (atIdx > -1 ? rest.slice(atIdx + 1).trim() : '') || flagDigest || currentDigest;
    if (!status) continue;
    if (forDigest !== currentDigest) {
      ignored.push(`${k} (for ${forDigest.slice(0, 12)}, current export is ${currentDigest.slice(0, 12)})`);
      continue;
    }
    keep[k] = { status, digest: currentDigest, at: new Date().toISOString() };
  }
  return ignored;
}

function verifyExport(old) {
  const bad = [];
  if (!old || !old.digest) bad.push(`${OUT} has no digest: run export-site.mjs`);
  if (old && old.exportDir && old.exportDir !== EXPORT_DIR) bad.push(`${OUT} points to "${old.exportDir}" instead of ${EXPORT_DIR}/; cut the export again with export-site.mjs`);
  const now = digestDir(EXPORT_DIR);
  if (!now || !now.files) bad.push(`no export artifact in ${EXPORT_DIR}/ (run export-site.mjs to build it from a clean checkout of HEAD)`);
  else if (old && old.digest && old.digest !== now.digest) bad.push(`the artifact in ${EXPORT_DIR}/ is not the export that was checked and approved (digest ${now.digest.slice(0, 12)} now, ${String(old.digest).slice(0, 12)} recorded)`);
  const head = gitHead();
  if (old && head) {
    if (!old.commit || old.commit === 'no-git') bad.push(`${OUT} has no real git commit while this is a git repo; cut the export again with export-site.mjs`);
    else if (!sameShip(old.commit, head)) bad.push(`HEAD is ${head.slice(0, 10)} but the export was cut from ${old.commit.slice(0, 10)}`);
  }
  return { bad, now };
}

const old = jr(OUT);

if (argv.includes('--verify')) {
  const { bad, now } = verifyExport(old);
  if (bad.length) { console.log('EXPORT VERIFY FAIL\n- ' + bad.join('\n- ')); process.exit(1); }
  console.log(`export verified: ${now.digest.slice(0, 12)} (${now.files} files in ${EXPORT_DIR}/, commit ${(old.commit || 'no-git').slice(0, 10)})`);
  process.exit(0);
}

if (argv.includes('--serve')) {
  const { bad } = verifyExport(old);
  if (bad.length) { console.log('EXPORT SERVE REFUSED\n- ' + bad.join('\n- ')); process.exit(1); }
  const port = Number(flag('--serve', '0')) || 0;
  const root = resolve(EXPORT_DIR);
  const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
  const srv = createServer((q, s) => {
    let p = decodeURIComponent((q.url || '/').split('?')[0]);
    let f = resolve(root, '.' + (p.startsWith('/') ? p : '/' + p));
    if (f !== root && !f.startsWith(root + (process.platform === 'win32' ? '\\' : '/'))) { s.writeHead(403).end(); return; }
    try { if (statSync(f).isDirectory()) f = join(f, 'index.html'); } catch {}
    if (!existsSync(f)) { s.writeHead(404).end('not found'); return; }
    s.writeHead(200, { 'content-type': MIME[extname(f).toLowerCase()] || 'application/octet-stream' }).end(readFileSync(f));
  });
  srv.listen(port, '127.0.0.1', () => console.log(`serving ${EXPORT_DIR}/ (digest ${old.digest.slice(0, 12)}) at http://127.0.0.1:${srv.address().port}`));
} else {
  const head = gitHead();
  if (!head) die('not a git repository (or no commits yet); commit the project first so the export is built from a clean checkout of HEAD');
  const bd = buildDirName();
  const dirty = dirtySource(bd);
  if (dirty && dirty.length) die(`source is not committed (${dirty.slice(0, 4).join(', ')}${dirty.length > 4 ? ', ...' : ''}); commit first so the export names a commit`);

  const flagDigest = flag('--digest', '');
  const recordOnly = argv.includes('--record-checks');
  const rebuild = argv.includes('--rebuild');
  const curExisting = digestDir(EXPORT_DIR);
  const canReuseExport = !rebuild && old && old.digest && old.commit === head && old.exportDir === EXPORT_DIR && curExisting && curExisting.files && curExisting.digest === old.digest;

  if (recordOnly) {
    if (!checks.length) die('--record-checks requires at least one --check name=pass');
    if (!canReuseExport) die(`cannot record checks: ${EXPORT_DIR}/ does not match an export cut from HEAD (${head.slice(0, 10)}). Run \`node scripts/export-site.mjs\` first, run checks against ${EXPORT_DIR}/, then record them`);
    const keep = validChecksFor(old.checks, old.digest);
    const ignored = applyChecks(keep, checks, old.digest, flagDigest);
    const rec = { ...old, checks: keep };
    mkdirSync('private', { recursive: true });
    writeFileSync(OUT, JSON.stringify(rec, null, 2) + '\n');
    console.log(`export ${rec.id} checks updated (${EXPORT_DIR}/, commit ${rec.commit.slice(0, 10)}); checks recorded: ${Object.keys(keep).join(', ') || 'none'}${ignored.length ? '; ignored for another digest: ' + ignored.join(', ') : ''}`);
    process.exit(0);
  }

  // If --check was passed and the exact artifact for HEAD already exists intact on disk, record checks against it without rebuilding.
  if (checks.length && canReuseExport) {
    const keep = validChecksFor(old.checks, old.digest);
    const ignored = applyChecks(keep, checks, old.digest, flagDigest);
    const rec = { ...old, checks: keep };
    mkdirSync('private', { recursive: true });
    writeFileSync(OUT, JSON.stringify(rec, null, 2) + '\n');
    console.log(`export ${rec.id} updated: ${curExisting.files} files in ${EXPORT_DIR}/, ${curExisting.routes.length} page(s), commit ${rec.commit.slice(0, 10)}; checks recorded: ${Object.keys(keep).join(', ') || 'none yet'}${ignored.length ? '; ignored for another digest: ' + ignored.join(', ') : ''}`);
    process.exit(0);
  }

  // Cut a fresh export from a clean checkout of HEAD in a temp worktree.
  const tmpRoot = mkdtempSync(join(tmpdir(), 'sw-export-'));
  const wt = join(tmpRoot, 'wt');
  let wtAdded = false;
  const cleanup = () => {
    try {
      const nm = join(wt, 'node_modules');
      if (existsSync(nm)) { if (process.platform === 'win32') rmdirSync(nm); else unlinkSync(nm); }
    } catch {}
    if (wtAdded) { try { spawnSync('git', ['worktree', 'remove', '--force', wt], { encoding: 'utf8' }); } catch {} }
    try { rmSync(tmpRoot, { recursive: true, force: true, maxRetries: 3 }); } catch {}
    if (wtAdded) { try { spawnSync('git', ['worktree', 'prune'], { encoding: 'utf8' }); } catch {} }
  };

  try {
    const gw = spawnSync('git', ['worktree', 'add', '--detach', wt, 'HEAD'], { encoding: 'utf8' });
    if (gw.status !== 0) { cleanup(); die(`cannot create a clean checkout of HEAD: ${(gw.stderr || gw.stdout || '').trim().split('\n').pop()}`); }
    wtAdded = true;

    if (existsSync('node_modules') && !existsSync(join(wt, 'node_modules'))) {
      try { symlinkSync(resolve('node_modules'), join(wt, 'node_modules'), 'junction'); }
      catch (e) { cleanup(); die(`cannot link node_modules into the clean checkout (${e.code || e.message}); run npm install and try again`); }
    }

    const wtBd = buildDirName(wt);
    const stk = stackName(wt);
    const customCmd = buildCmdFromAgents(wt);
    const wtPkgPath = join(wt, 'package.json');

    if (customCmd) {
      const br = spawnSync(customCmd, { cwd: wt, encoding: 'utf8', shell: true, env: { ...process.env, CI: '1' } });
      if (br.status !== 0) { cleanup(); die(`clean-checkout build failed (${customCmd}): ${((br.stderr || br.stdout || '').trim().split('\n').pop() || 'exit ' + br.status).slice(0, 200)}`); }
    } else if (existsSync(wtPkgPath)) {
      const pkg = jr(wtPkgPath);
      if (pkg && pkg.scripts && pkg.scripts.build) {
        const br = spawnSync('npm', ['run', 'build'], { cwd: wt, encoding: 'utf8', shell: process.platform === 'win32', env: { ...process.env, CI: '1' } });
        if (br.status !== 0) { cleanup(); die(`clean-checkout build failed (npm run build with CI=1): ${((br.stderr || br.stdout || '').trim().split('\n').pop() || 'exit ' + br.status).slice(0, 200)}`); }
      } else if (stk !== 'plain-html') {
        cleanup(); die('package.json in HEAD has no scripts.build (cannot build the clean checkout)');
      }
    } else if (stk !== 'plain-html') {
      cleanup(); die(`no package.json in HEAD for stack "${stk}" (cannot build the clean checkout)`);
    }

    const srcOut = wtBd === '.' ? wt : join(wt, wtBd);
    if (!existsSync(srcOut)) { cleanup(); die(`clean-checkout build produced no ${wtBd}/ folder`); }

    rmSync(EXPORT_DIR, { recursive: true, force: true });
    mkdirSync(EXPORT_DIR, { recursive: true });
    if (wtBd === '.') {
      cpSync(wt, EXPORT_DIR, { recursive: true, filter: s => !SKIP_TOP.has(s.slice(wt.length).split(/[\\/]/).filter(Boolean)[0] || '') });
    } else {
      cpSync(srcOut, EXPORT_DIR, { recursive: true });
    }
    cleanup();

    const now = digestDir(EXPORT_DIR);
    if (!now || !now.files) die(`the clean-checkout build in ${wtBd}/ produced no files`);

    const keep = old && old.digest === now.digest ? validChecksFor(old.checks, now.digest) : {};
    const ignored = applyChecks(keep, checks, now.digest, flagDigest);
    const rec = { id: now.digest.slice(0, 12), digest: now.digest, commit: head, buildDir: wtBd, exportDir: EXPORT_DIR, files: now.files, routes: now.routes, builtAt: new Date().toISOString(), checks: keep };
    mkdirSync('private', { recursive: true });
    writeFileSync(OUT, JSON.stringify(rec, null, 2) + '\n');
    console.log(`export ${rec.id} built from clean HEAD into ${EXPORT_DIR}/: ${now.files} files, ${now.routes.length} page(s), commit ${rec.commit.slice(0, 10)}; checks recorded: ${Object.keys(keep).join(', ') || 'none yet'}${ignored.length ? '; ignored for another digest: ' + ignored.join(', ') : ''}`);
  } catch (e) {
    cleanup();
    die(e && e.message ? e.message : String(e));
  }
}
