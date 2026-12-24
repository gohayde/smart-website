#!/usr/bin/env node
// Hard phase gates. Why: the workflow once jumped to build without the sitemap and section map. Every phase now
// has required output files; a phase is only "done" when they exist and pass checks, and a later phase refuses to start
// until all earlier phases are logged done. Run from the project root.
//   node gate.mjs status
//   node gate.mjs check <phase>                    exit 1 and list what is missing if any earlier phase is not verified done
//   node gate.mjs done <phase> [--approved "<version or file>"] [--note "text"] [--lane base|reference|scratch]
// RECEIPTS (scripts/run-skill.mjs): every sub-skill and script a phase relies on leaves private/receipts/<n>-<skill>-<command>.json with
// SHA-256 hashes of its outputs. `check` and `done` verify the receipts the phase needs and re-hash the outputs: a missing receipt or a
// hand edit after the receipt fails the gate. `done <n> --backfill "<reason>"` skips receipts but stamps BACKFILLED, NOT VERIFIED; a project
// with any backfilled phase cannot pass phase 9. Log lines carry the git commit hash.
// The log is private/phase-log.jsonl (append only) and a line is added to WORKFLOW.md under "## Change log".
import { existsSync, readFileSync, appendFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { registryProblem } from './registry.mjs';
import { EXPORT_DIR, digestDir, buildDirName, gitHead, sameShip } from './export-lib.mjs';
import { stateProblems, readState } from './state.mjs';
import { PASS_ORDER } from './registry.mjs';
import { replyProblems } from './check-reply.mjs';
import { parseDesignSurfaces, loadLooks } from './surface-lib.mjs';
const HERE = dirname(fileURLToPath(import.meta.url));
const cohesion = mode => { const r = spawnSync('node', [join(HERE, 'check-cohesion.mjs'), mode], { encoding: 'utf8' }); if (r.status === 0) return []; const l = (r.stdout || '').split('\n').filter(x => x.startsWith('- ')).map(x => x.slice(2)); return l.length ? l : [`check-cohesion ${mode} crashed or printed nothing (exit ${r.status}): ${(r.stderr || '').split('\n').find(Boolean) || 'no message'}. A crashed check is a failed check`]; };
const [cmd, p, ...rest0] = process.argv.slice(2); const rest = p && String(p).startsWith('--') ? [p, ...rest0] : rest0; // a command with flags only (pages-open) must not lose its first flag
const flag = (n, d) => { const i = rest.indexOf(n); return i > -1 && rest[i + 1] !== undefined && !String(rest[i + 1]).startsWith('--') ? rest[i + 1] : d; };
const LOG = 'private/phase-log.jsonl';
const readLog = () => existsSync(LOG) ? readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
const doneMap = () => { const m = {}; for (const e of readLog()) { if (e.event === 'done') m[e.phase] = e; if (e.event === 'reopen') delete m[e.phase]; } return m; };
const lane = () => { const m = doneMap(); const f = ex('private/lane.txt') ? readFileSync('private/lane.txt', 'utf8').trim() : ''; const l = (m[1] && m[1].lane) || flag('--lane') || f || 'scratch'; return l === 'template' ? 'base' : l; };
// Where a base template lives: the project's own templates/ first, then the skill's (a base is a skill asset, not client code).
const baseDir = id => [join('templates', id), join(HERE, '..', 'templates', id)].find(d => ex(join(d, 'slots.schema.json')));
const ex = f => existsSync(f), size = f => ex(f) ? statSync(f).size : 0;
const files = (d, re) => ex(d) ? readdirSync(d).filter(f => re.test(f)) : [];
const json = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
const NAMES = ['Setup check', 'Lane', 'Interview, research, brief.md', 'Init, look, style sheet, DESIGN.md', 'Reference, sitemap, content, section map', 'Mock and assets (visual approval)', 'Build', 'Score and fix loop', 'Finish on one export', 'Handoff'];
const NEEDS_APPROVAL = new Set([3, 5, 9]);
const needsApproval = n => NEEDS_APPROVAL.has(n) && !(n === 3 && lane() === 'base');


const sha = f => createHash('sha256').update(readFileSync(f)).digest('hex');
const RD = 'private/receipts';
const receipts = () => files(RD, /^\d+-.*\.json$/).sort((a, b) => parseInt(a, 10) - parseInt(b, 10)).map(f => { try { return JSON.parse(readFileSync(join(RD, f), 'utf8')); } catch { return null; } }).filter(Boolean);
const latest = id => receipts().filter(r => r.id === id && r.status === 'ok' && !registryProblem(r)).pop();
const badLatest = id => { const r = receipts().filter(x => x.id === id && x.status === 'ok').pop(); return r ? registryProblem(r) : ''; };
const lastNum = (d, re) => Math.max(0, ...files(d, re).map(f => Number((f.match(/\d+/g) || ['0']).pop())));
const commit = () => { const r = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : 'no-git'; };
// Home first is the DEFAULT order for every project (v0.6.0): gates cover Home until Hadi approves it with the client's feedback in hand (`gate.mjs pages-open`), then the other pages.
const homeFirst = () => !/Scope:\s*full/i.test(ex('SCOPE.md') ? readFileSync('SCOPE.md', 'utf8') : '');
// After `gate.mjs pages-open`, Home has already finished gates 0-9 (including its :pass); gates 6-9 now run for the new pages only.
const pagesOpened = () => !homeFirst() && readLog().some(e => e.event === 'pages-open');
const inScope = pgs => homeFirst() ? pgs.filter(p => !p.slug || /^\/?(home)?\/?$/.test(p.slug)) : pgs.filter(p => p.in_scope !== false);
const pages = () => { const sm = json('SITEMAP.json'); return sm && Array.isArray(sm.pages) && inScope(sm.pages).length ? inScope(sm.pages).map(p => ((p.slug || 'home').replace(/^\/|\/$/g, '') || 'home').replace(/\//g, '-')) : ['home']; };
const lastRound = () => lastNum('private', /^score-\d+\.md$/);
// Home's pass proof: the digest of the decisions and the check file, logged when gate 7 closed for Home. Editing decisions-check.json to ok:true afterwards does not match it.
const passDigest = () => createHash('sha256').update((ex('private/pass/decisions-check.json') ? readFileSync('private/pass/decisions-check.json') : '') + '|' + (ex('private/pass/decisions.json') ? readFileSync('private/pass/decisions.json') : '')).digest('hex');
const passProofProblem = () => { const dc = json('private/pass/decisions-check.json'); if (!dc || dc.ok !== true) return 'private/pass/decisions-check.json is missing or not ok: true'; const d7 = readLog().filter(e => e.event === 'done' && e.phase === 7 && e.passDigest).pop(); if (!d7) return 'gate 7 was not logged done with a pass digest (close Home gate 7 with this version of the gate)'; if (d7.passDigest !== passDigest()) return 'private/pass/decisions.json or decisions-check.json changed after Home gate 7 closed'; return ''; };
// Receipt ids each phase needs (ids are set by --id when the receipt is made).
// Shape once per distinct layout, not once per page (v0.5.0): pages that share a layout family list it in SITEMAP.json as "layout"; no layout means one family per page.
const layoutShapes = () => { const sm = json('SITEMAP.json'); if (!sm || !Array.isArray(sm.pages)) return ['impeccable-shape-home']; const sc = inScope(sm.pages); if (!sc.length) return ['impeccable-shape-home']; const fam = new Set(sc.map(p => ((p.layout || p.slug || 'home') + '').replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home')); return [...fam].map(f => `impeccable-shape-${f}`); };
function required(n) {
  const L = lane();
  switch (n) {
    case 0: return ['tool-check'];
    case 1: return ['lane'];
    case 2: return ['research-competitors', 'brief-form', ...(L === 'reference' ? ['reference-breakdown'] : [])];
    case 3: return L === 'base' ? ['impeccable-init-style'] : ['impeccable-init-style', 'impeccable-shape-site', 'impeccable-document-style', 'style-sheet-image', 'look-distinct'];
    case 4: return L === 'base' ? ['website-pass', 'slots-validated', 'content-check'] : ['sitemap-builder', 'website-pass', 'rhythm', 'content-check'];
    case 5: return L === 'base' ? ['brief-check-mock', 'approval'] : ['mock-images', 'assets', 'brief-check-mock', 'approval'];
    case 6: return L === 'base' ? ['build', 'lint-tokens'] : [...layoutShapes(), 'impeccable-design-home', ...(homeFirst() ? [] : ['impeccable-design-pages']), 'impeccable-extract-home', 'build', 'lint-tokens'];
    case 7: { const n7 = lastRound() || 1; const base7 = [`detect-${n7}`, `audit-page-${n7}`, `critique-${n7}`, `score-${n7}`, `check-rhythm-${n7}`, `check-buttons-${n7}`, `lint-tokens-${n7}`, `check-links-${n7}`, 'brief-check-prepass']; return pagesOpened() ? base7 : [...base7, 'impeccable-critique-prepass', 'impeccable-detect-prepass', 'impeccable-audit-prepass', ...PASS_ORDER.map(c => `impeccable-${c}-pass`), 'pass-decisions']; }
    case 8: return ['impeccable-polish-finish', 'impeccable-harden-finish', 'impeccable-clarify-finish', 'brief-check-clarify', 'lint-tokens-final', 'check-links-final', 'checker', 'lighthouse', 'contact-test', 'export'];
    case 9: return ['handoff', 'brief-check-handoff', 'brief-coverage', 'content-check-final'];
    default: return [];
  }
}
const MUTABLE_RE = /^(src|dist|out|public|content)\//;
// Registered commands allowed to write mutable site files (src/dist/out/public/content) after an earlier phase closed.
// Phase 4/5 receipts allow a changed hash on a mutable file ONLY when one of these registered commands ran AFTER that
// receipt and itself recorded the file's CURRENT sha256 (hand-edits and unregistered receipts still fail).
const LATER_WRITER_ID = /^(website-pass|assets|build|impeccable-(design|craft|extract)-(home|pages|finish)|impeccable-(polish|harden|clarify)-finish)$/;
const normPath = p => String(p).replace(/\\/g, '/');
const laterWriterById = (filePath, afterSeq, curHash, idRe) => {
  const norm = normPath(filePath);
  return receipts().some(r => r.status === 'ok' && !registryProblem(r) && idRe.test(r.id) && r.seq > afterSeq && (r.writes || []).some(w => normPath(w.path) === norm && w.sha256 === curHash));
};
// A :pass patch Hadi approved and that `cards.mjs apply --cmd <name>` applied is a recorded writer: apply.json keeps each touched file's sha256 right after the apply, so a hand edit made afterwards still fails.
const approvedPatchWriter = (filePath, curHash) => {
  const ap = json('private/pass/applied.json'); const norm = normPath(filePath);
  if (!ap || !Array.isArray(ap.applied)) return false;
  const dec = json('private/pass/decisions.json') || {};
  return ap.applied.some(e => {
    if (!(e.files || []).some(f => normPath(f.path) === norm && f.sha256 === curHash)) return false;
    // The entry must belong to a real approved proposal: an apply decision on this exact patch, an authorising card, and the patch itself must touch this file.
    const d = dec[e.cmd]; if (!d || d.decision !== 'apply' || d.sig !== e.sig) return false;
    if (!d.auto) { const cf = json(`private/cards/${d.card}.json`); if (!cf || !cf.answer || !/^(apply|yes|approve)/i.test(String(cf.answer).trim().replace(/^[^a-z]+/i, '')) || cf.passSig !== e.sig) return false; }
    const pt = ex(`private/pass/${e.cmd}.patch`) ? readFileSync(`private/pass/${e.cmd}.patch`, 'utf8') : '';
    return [...pt.matchAll(/^\+\+\+ b\/(.+)$/gm)].some(m => normPath(m[1].trim()) === norm);
  });
};
const laterDeclaredWriterMatches = (filePath, afterSeq, curHash) => laterWriterById(filePath, afterSeq, curHash, LATER_WRITER_ID) || approvedPatchWriter(filePath, curHash);
// Commit of Home's approved Phase 9 export before pages-open: allows files changed by approved Home :pass patches
// (which apply via git apply without a per-file write receipt) while still refusing any post-Home hand-edit.
const homeExportCommit = beforeAt => {
  const e = readLog().filter(x => x.event === 'done' && x.phase === 9 && x.exportCommit && x.exportCommit !== 'no-git' && (!beforeAt || !x.at || Date.parse(x.at) <= beforeAt)).pop();
  return e ? e.exportCommit : null;
};
const matchesHomeExport = (norm, beforeAt) => {
  const rev = homeExportCommit(beforeAt);
  if (!rev) return false;
  if (spawnSync('git', ['cat-file', '-e', `${rev}:${norm}`], { encoding: 'utf8' }).status !== 0) return false;
  return spawnSync('git', ['-c', 'core.filemode=false', 'diff', '--quiet', rev, '--', norm], { encoding: 'utf8' }).status === 0;
};
// Within phase 6 or 8, an earlier required writer's output may be overwritten by a later required writer of the same phase (e.g. design -> extract, polish -> harden -> clarify).
const laterWriterExists = (filePath, afterSeq, reqIds) => {
  const norm = normPath(filePath);
  return receipts().some(r => r.status === 'ok' && !registryProblem(r) && LATER_WRITER_ID.test(r.id) && (!reqIds || reqIds.has(r.id)) && r.seq > afterSeq && (r.writes || []).some(w => normPath(w.path) === norm));
};
const lastReopen = n => {
  const e = readLog().filter(x => x.event === 'reopen' && x.phase === n).pop();
  const at = e && e.at ? Date.parse(e.at) : 0;
  return Number.isFinite(at) && at > 0 ? { at, note: e.note || '' } : null;
};
// Home's own layout shape id: the layout family of the page whose slug is "/" or "home" (not always "home").
const homeShapeId = () => { const sm = json('SITEMAP.json'); const hp = sm && Array.isArray(sm.pages) ? sm.pages.find(p => !p.slug || /^\/?(home)?\/?$/.test(p.slug)) : null; const f = hp ? (((hp.layout || hp.slug || 'home') + '').replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home') : 'home'; return `impeccable-shape-${f}`; };
const HOME_KEEP_IDS = () => new Set([homeShapeId(), 'impeccable-shape-home', 'impeccable-design-home', 'impeccable-extract-home']);
const isKeepHome = (n, id, reopen) => n === 6 && !!reopen && reopen.note === 'pages-open' && HOME_KEEP_IDS().has(id);
const receiptPredatesReopen = (n, id, r, reopen) => {
  if (!reopen || isKeepHome(n, id, reopen)) return false;
  const rAt = Date.parse(r.ended || r.started || '');
  return !Number.isFinite(rAt) || rAt < reopen.at;
};
function verifyReceipts(n, { forEarlier = false } = {}) {
  const bad = []; const reqIds = new Set(required(n)); const reopen = lastReopen(n);
  for (const id of reqIds) {
    const r = latest(id);
    if (!r && badLatest(id)) { bad.push(`${badLatest(id)}; a receipt that does not match the registry does not count`); continue; }
    if (!r) { bad.push(`missing receipt "${id}" (node scripts/run-skill.mjs ... --id ${id}); a file existing is not proof the step ran`); continue; }
    const keepHome = isKeepHome(n, id, reopen);
    if (receiptPredatesReopen(n, id, r, reopen)) {
      bad.push(`receipt "${id}" predates the phase ${n} reopen (${new Date(reopen.at).toISOString()}); re-run it for the reopened scope`); continue;
    }
    for (const rd of r.reads || []) {
      const norm = normPath(rd.path);
      if (!ex(rd.path)) bad.push(`receipt "${id}": input ${rd.path} is gone`);
      else {
        const cur = sha(rd.path);
        if (cur !== rd.sha256) {
          if (forEarlier && n >= 6 && MUTABLE_RE.test(norm)) continue;
          if (forEarlier && (n === 4 || n === 5) && MUTABLE_RE.test(norm) && laterDeclaredWriterMatches(norm, r.seq, cur)) continue;
          if (forEarlier && n === 5 && pagesOpened() && /^(SECTION-MAP\.json|RHYTHM\.md)$/.test(norm)) continue;
          if (forEarlier && n === 5 && pagesOpened() && norm === 'SITEMAP.json' && laterWriterById(norm, r.seq, cur, /^sitemap-builder$/)) continue;
          if (keepHome && MUTABLE_RE.test(norm) && (laterDeclaredWriterMatches(norm, r.seq, cur) || matchesHomeExport(norm, reopen.at))) continue;
          if (keepHome && norm === 'SITEMAP.json' && laterWriterById(norm, r.seq, cur, /^sitemap-builder$/)) continue;
          if (keepHome && /^(SECTION-MAP\.json|RHYTHM\.md)$/.test(norm) && laterWriterById(norm, r.seq, cur, /^website-pass$/)) continue;
          bad.push(`receipt "${id}": input ${rd.path} was edited after the check ran; run the check again`);
        }
      }
    }
    for (const w of r.writes || []) {
      const norm = normPath(w.path);
      if (!ex(w.path)) bad.push(`receipt "${id}": output ${w.path} is gone`);
      else {
        const cur = sha(w.path);
        if (cur !== w.sha256) {
          if (forEarlier && n >= 6 && MUTABLE_RE.test(norm)) continue;
          if (forEarlier && (n === 4 || n === 5) && MUTABLE_RE.test(norm) && laterDeclaredWriterMatches(norm, r.seq, cur)) continue;
          if (keepHome && MUTABLE_RE.test(norm) && (laterDeclaredWriterMatches(norm, r.seq, cur) || matchesHomeExport(norm, reopen.at))) continue;
          if (!forEarlier && (n === 6 || n === 8) && MUTABLE_RE.test(norm) && (laterWriterExists(norm, r.seq, reqIds) || approvedPatchWriter(norm, cur))) continue;
          bad.push(`receipt "${id}": ${w.path} was edited after the receipt (hash differs). Re-run the owner skill, or make a new receipt with --reason "<why>"`);
        }
      }
    }
  }
  return bad;
}

const seqOf = id => { const r = latest(id); return r ? r.seq : -1; };
const orderBad = (a, b, why) => seqOf(a) > -1 && seqOf(b) > -1 && seqOf(a) > seqOf(b) ? [`${why}: "${a}" must come before "${b}" (receipt order is checked)`] : [];
const wfText = () => ex('WORKFLOW.md') ? readFileSync('WORKFLOW.md', 'utf8') : '';
// Returns an array of problems; empty means the phase outputs are present and valid.
function verify(n) {
  const L = lane(); const bad = []; const need = (f, min = 1) => { if (size(f) < min) bad.push(`missing or empty: ${f}`); };
  if (n === 0) {
    need('WORKFLOW.md', 40);
    const ag = ex('AGENTS.md') ? readFileSync('AGENTS.md', 'utf8') : ''; const wf = ex('WORKFLOW.md') ? readFileSync('WORKFLOW.md', 'utf8') : '';
    const sm = ag.match(/^\s*(?:[-*]\s+)?(?:\*\*)?Stack(?:\*\*)?:\s*(?:\*\*)?\s*`?([\w-]+)/im);
    if (!sm) bad.push('AGENTS.md has no "Stack:" line (astro-static is the default for new sites; an existing repo must declare the stack it really has)');
    else {
      const pk = json('package.json'); const deps = pk ? { ...(pk.dependencies || {}), ...(pk.devDependencies || {}) } : {};
      const real = deps.astro ? 'astro-static' : deps.next ? 'nextjs-static' : pk ? 'other' : 'none';
      const decl = sm[1].toLowerCase();
      if (real !== 'none' && real !== 'other' && decl !== real) bad.push(`stack mismatch: AGENTS.md says "${decl}" but package.json has ${real === 'astro-static' ? 'astro' : 'next'}. Check the real repo, then fix the line (or get Hadi's yes to migrate with modules/stack-migrate) and log it in WORKFLOW.md`);
      if (real === 'none' && decl !== 'astro-static' && decl !== 'plain-html') bad.push('new project with no package.json: Stack must be astro-static (default) or plain-html');
    }
    { const tl = json('private/tools.json'); const g = tl && tl.seats && tl.seats.gemini; const gs = g ? (g.status || (g.ok ? 'ok' : 'missing')) : null;
      if (tl && gs && gs !== 'ok' && !json('private/fallback.json')) bad.push(`Gemini is ${gs} (${(g && g.reason) || 'no reason recorded'}). Ask the ONE fallback card ("Gemini cannot run unattended here, Codex will run the Impeccable pass, OK?") and record it: node scripts/cards.mjs fallback --runner codex|claude`); }
    { const pn = (wf.match(/Preview project:\s*`?([a-z0-9.-]+)/i) || [])[1] || ''; const nm = pn.replace(/\.pages\.dev$/, ''); if (!/\.pages\.dev$/.test(pn) || !/^[a-z][a-z0-9]*(-[a-z0-9]+)+$|^[a-z]{4,}$/.test(nm) || /^[0-9a-f]{8,}$/.test(nm) || /^(project|site|preview|test|app|website)$/.test(nm)) bad.push('WORKFLOW.md needs "Preview project: <readable-name>.pages.dev" (for example dr-ranen-rambrij.pages.dev), not a random or generic name'); if (!/##\s*Go-live flip/i.test(wf)) bad.push('WORKFLOW.md needs a "## Go-live flip" section (the steps that turn noindex off, written once and run only when Hadi says go)'); }
    { const cm = ex('CLAUDE.md') ? readFileSync('CLAUDE.md', 'utf8') : ''; if (!/@AGENTS\.md/.test(cm) || !/docs\/CLIENT-BRIEF\.md/.test(cm) || cm.split('\n').length > 20) bad.push('CLAUDE.md must stay a pointer: "@AGENTS.md" plus the path docs/CLIENT-BRIEF.md (under 20 lines)'); if (!/docs\/CLIENT-BRIEF\.md/.test(ag) || !/never invent/i.test(ag) || !/client'?s form wins/i.test(ag)) bad.push('AGENTS.md has no brief rule: "Before writing or changing any content, read docs/CLIENT-BRIEF.md ... Never invent ... Where sources disagree, the client\'s form wins."'); }
    if (!/Council seats:\s*\S+/i.test(wf)) bad.push('WORKFLOW.md has no "Council seats:" line (record which seats really work on the PC, for example "codex ok, gemini missing")');
  }
  if (n === 1) { need('WORKFLOW.md', 40); if (!/Lane:\s*(base|reference|scratch|template)/i.test(ex('WORKFLOW.md') ? readFileSync('WORKFLOW.md', 'utf8') : '')) bad.push('WORKFLOW.md has no "Lane:" line'); }
  if (n === 2) {
    need('brief.md', 800); need('private/COMPETITORS.md', 200); need('docs/CLIENT-BRIEF.md', 200);
    const bt = ex('brief.md') ? readFileSync('brief.md', 'utf8') : '';
    for (const k of ['business', 'audience', 'services', 'fees', 'hours', 'main action', 'constraints', 'assumptions']) if (!new RegExp('(^|\\n)\\s*(#{1,4}\\s*|\\*\\*)?' + k.replace(' ', '[ _-]') + '(\\*\\*)?\\s*[:\\n]', 'i').test(bt)) bad.push(`brief.md has no "${k}" section (schema: business, audience, services, fees, hours, main action, constraints, assumptions)`);
    const ct = ex('private/COMPETITORS.md') ? readFileSync('private/COMPETITORS.md', 'utf8') : '';
    if ((ct.match(/^\s*(?:#{2,4}\s*)?\d+[.)]\s+\S/gm) || []).length < 3) bad.push('private/COMPETITORS.md needs at least 3 ranked sites (lines starting 1. 2. 3.)');
    if (!json('docs/onboarding.json')) bad.push('docs/onboarding.json missing or not valid JSON');
    if (L === 'reference') {
      need('private/reference/BREAKDOWN.md', 300);
      const bd = ex('private/reference/BREAKDOWN.md') ? readFileSync('private/reference/BREAKDOWN.md', 'utf8') : '';
      const rowsBd = (bd.match(/^\|.*\b(dark|light|tint|band|image)\b.*\|/gim) || []).length;
      if (rowsBd < 3) bad.push('BREAKDOWN.md needs a table with one row per reference section: | section | job | surface (dark/light/tint/band/image) | spacing |');
      if (!/stagger|staircase/i.test(bd)) bad.push('BREAKDOWN.md has no stagger direction for card grids (for example "lowest left, highest right")');
      if (!/footer/i.test(bd)) bad.push('BREAKDOWN.md has no footer structure (columns, socials, big name)');
      if (!/rhythm/i.test(bd)) bad.push('BREAKDOWN.md has no "Rhythm" part (surface order and exact band colours per section)');
      if (!/\b(keep)\b/i.test(bd) || !/\b(drop|change)\b/i.test(bd)) bad.push('BREAKDOWN.md has no keep / change / drop line per reference section (one readable line of reason each)');
    }
    if (L === 'scratch') need('private/DIRECTION-BRIEF.md', 300);
    if (ex('brief.md') && /\b(TODO|TBD|\[ask\])\b/i.test(readFileSync('brief.md', 'utf8'))) bad.push('brief.md still has TODO/TBD/[ask] gaps; research or ask them');
  }
  if (n === 3 && L === 'base') { need('PRODUCT.md', 200); need('private/BASE.json', 10); const bj = json('private/BASE.json'); if (!bj || !bj.base || !bj.preset) bad.push('private/BASE.json needs { "base": "<id from templates/index.json>", "preset": "<token preset id>" }'); }
  else if (n === 3) {
    need('PRODUCT.md', 200); need('private/style-sheet.html', 500); need('DESIGN.md', 300);
    const lk = json('private/LOOK.json'); const looksData = loadLooks();
    if (!lk || !lk.id) bad.push('private/LOOK.json is missing or has no archetype id (ask the look card first, then run `node scripts/cards.mjs look --archetype <id> --card <id>`)');
    else {
      if (!(looksData.archetypes || []).some(a => a.id === lk.id)) bad.push(`private/LOOK.json archetype "${lk.id}" is not in references/looks.json`);
      if (!lk.tone || !lk.displayFontClass || !lk.heroShape) bad.push('private/LOOK.json must record tone, displayFontClass and heroShape (use `node scripts/cards.mjs look`)');
      const lc = lk.card ? json(`private/cards/${lk.card}.json`) : null;
      if (!lc || !lc.answer) bad.push(`private/LOOK.json needs an answered look card private/cards/${lk.card || 'look'}.json`);
    }
    const dd = ex('DESIGN.md') ? readFileSync('DESIGN.md', 'utf8') : '';
    const ds = parseDesignSurfaces(dd);
    bad.push(...ds.problems);
    if (ds.mode === 'legacy-colors') {
      if (!ds.legacySpacing.container && !dd.includes('--container')) bad.push('DESIGN.md has no container width (spacing.container or --container)');
    } else {
      for (const t of ['--container', '--space-1', '--space-4']) if (!dd.includes(t)) bad.push(`DESIGN.md does not define ${t} (one container width, 12 columns, 4 spacing steps)`);
      if (!/^---[\s\S]*?tokens:[\s\S]*?---/.test(dd)) bad.push('DESIGN.md has no frontmatter with a tokens: block (the source of truth; CSS :root is checked against it by lint-tokens)');
    }
    need('private/style-sheet.png', 1000);
    if (!/card/i.test(dd)) bad.push('DESIGN.md has no card component spec (one card: image ratio, icon slot, title, 2 lines, one action)');
  }
  if (n === 4 && L === 'base') { need('SCOPE.md', 100); need('content/site.json', 20); const bj = json('private/BASE.json'); if (bj && bj.base) { const bd = baseDir(bj.base); const sch = bd ? join(bd, 'slots.schema.json') : null; if (!sch) bad.push(`no base "${bj.base}" with a slots.schema.json in ./templates or in the skill's templates/ (templates/index.json lists qualified bases; none yet means use the standard lane)`); else { const r = spawnSync('node', [join(HERE, 'validate-slots.mjs'), '--schema', sch], { encoding: 'utf8' }); if (r.status !== 0) bad.push('validate-slots failed: ' + (r.stdout || r.stderr).split('\n').filter(Boolean).slice(0, 4).join(' | ')); } } }
  else if (n === 4) {
    need('SCOPE.md', 100); need('content/site.json', 20); need('SITEMAP.json', 50); need('SECTION-MAP.json', 50); need('RHYTHM.md', 40);
    const rs = ex('private/REQUIRED-SECTIONS.md') ? readFileSync('private/REQUIRED-SECTIONS.md', 'utf8') : '';
    { const m = rs.match(/sticky\s*cta\s*:\s*(.+)/i); if (!m) bad.push('private/REQUIRED-SECTIONS.md has no "Sticky CTA: <label>" line (the site\'s main call to action, always on screen on desktop and phone; the label is the client\'s marketing action, for example "Book now" or "Get a quote")'); else if (/^(whatsapp|call|phone|email|contact|submit|click here|learn more|n\/a|tbd)\b/i.test(m[1].trim())) bad.push(`the Sticky CTA label "${m[1].trim()}" is a channel or a placeholder; write the marketing action ("Book your visit", "Get your free quote")`); }
    if (!/directions/i.test(rs)) bad.push('private/REQUIRED-SECTIONS.md has no "Directions" line (the circular map-pin button, or "Directions: n/a - no physical address")');
    if (!/Signed off:\s*yes/i.test(rs)) bad.push('private/REQUIRED-SECTIONS.md is missing or has no "Signed off: yes" line');
    if (ex('RHYTHM.md') && ex('SECTION-MAP.json')) bad.push(...cohesion('rhythm'), ...cohesion('fluff'));
    const sm = json('SITEMAP.json'), sec = json('SECTION-MAP.json');
    if (!sm || !Array.isArray(sm.pages) || !sm.pages.length) bad.push('SITEMAP.json has no pages[]');
    else if (!sec || typeof sec.routes !== 'object') bad.push('SECTION-MAP.json needs { "routes": { "<slug>": [ { "section_id", "component", "variant", "source": "reference|base|new", "mobile" } ] } }');
    else for (const pg of inScope(sm.pages)) {
      const slug = (pg.slug || 'home').replace(/^\/|\/$/g, '') || 'home';
      const cf = `content/${slug}.json`; if (!ex(cf) && !(slug === 'home' && ex('content/home.json'))) bad.push(`no content file for page "${slug}" (${cf})`);
      const rows = sec.routes[slug] || sec.routes[pg.slug]; if (!rows || !rows.length) { bad.push(`SECTION-MAP.json has no sections for page "${slug}"`); continue; }
      for (const s of (pg.sections || [])) if (!rows.some(r => r.section_id === s.id)) bad.push(`page "${slug}": section "${s.id}" has no entry in SECTION-MAP.json`);
      for (const r of rows) if (typeof r.word_budget !== 'number' || !Array.isArray(r.elements)) bad.push(`page "${slug}": section-map row ${r.section_id} needs word_budget (number) and elements (array: headline, one line, one proof, one action)`);
      for (const r of rows) if (!['what', 'trust', 'cost', 'book', 'other'].includes(r.visitor_question)) bad.push(`page "${slug}": section-map row ${r.section_id} needs visitor_question (what | trust | cost | book | other); the order follows the visitor's questions`);
      for (const r of rows) if (!r.component || !r.source) bad.push(`page "${slug}": section-map row ${r.section_id} needs component and source`);
    }
  }
  if (n === 5 && L === 'base') { if (!files('private/populated', /\.(png|jpe?g)$/i).length) bad.push('no populated screenshots in private/populated/ (Home and one service page, at 1440 and 390)'); need('private/ASSET-MANIFEST.json', 10); }
  else if (n === 5) {
    const mocks = files('private/mocks', /\.(png|jpe?g)$/i);
    if (!mocks.length) bad.push('no mock images in private/mocks/');
    else if (L === 'scratch' && (!mocks.filter(f => /1440/.test(f)).length || !mocks.filter(f => /390/.test(f)).length)) bad.push('private/mocks/ needs Home mock images at 1440 and 390 (file names contain 1440 and 390)');
    need('private/ASSET-MANIFEST.json', 10); need('private/CUT-LOG.md', 40);
    { const sec0 = json('SECTION-MAP.json'); const nHome = sec0 && sec0.routes && (sec0.routes.home || []).length; const sbs = files('private/sbs', /\.(png|jpe?g)$/i); if (L === 'reference' && (!sbs.filter(f => /1440/.test(f)).length || !sbs.filter(f => /390/.test(f)).length || (nHome && sbs.filter(f => /1440/.test(f)).length < nHome) || (nHome && sbs.filter(f => /390/.test(f)).length < nHome))) bad.push('private/sbs/ needs one reference-beside-build image per Home section at 1440 and at 390 (file names contain 1440 or 390)');
      const l5 = readLog().filter(e => e.event === 'done' && e.phase === 5).pop(); const sig = sec0 && sec0.routes ? createHash('sha256').update(JSON.stringify(Object.entries(sec0.routes).filter(([k]) => k === 'home').map(([k, v]) => [k, v.map(r => r.section_id)]))).digest('hex').slice(0, 16) : ''; if (l5 && l5.sectionSig && l5.sectionSig !== sig) bad.push('the section order or count changed after Hadi approved the mocks; the approval no longer applies. Reopen phase 5 and get a new yes'); }
    if (!files('private', /^rhythm-strip\.(png|jpe?g)$/i).length) bad.push('no private/rhythm-strip.png (coloured-block picture of the section rhythm; Hadi approves it with the mocks)');
    const man = json('private/ASSET-MANIFEST.json'), sec5 = json('SECTION-MAP.json');
    if (man && sec5 && sec5.routes) {
      const list = Array.isArray(man) ? man : (man.assets || []); const have = new Map(list.map(a => [a.slot, a]));
      for (const [pg, rows] of Object.entries(sec5.routes)) for (const r of rows) for (const c of (r.cards || [])) {
        const a = have.get(c.slot || c); if (!a) bad.push(`${pg}/${r.section_id}: card "${c.slot || c}" has no row in ASSET-MANIFEST.json (each card needs a custom icon and image)`);
        else if (a.status === 'blocked' || (!a.file && !a.source)) bad.push(`${pg}/${r.section_id}: card asset "${c.slot || c}" is not ready (status blocked or no file)`);
      }
    }
  }
  if (n >= 6 && pagesOpened()) { const pp = passProofProblem(); if (pp) bad.push('Home :pass proof is not valid: ' + pp + ' (Home must have finished its :pass before pages can clear gates 6-9)'); }
  if (n === 6) {
    const ag6 = ex('AGENTS.md') ? readFileSync('AGENTS.md', 'utf8') : ''; const stk = ((ag6.match(/^\s*(?:[-*]\s+)?(?:\*\*)?Stack(?:\*\*)?:\s*(?:\*\*)?\s*`?([\w-]+)/im) || [])[1] || 'astro-static').toLowerCase(); const bo = ((ag6.match(/^\s*(?:[-*]\s+)?(?:\*\*)?Build output(?:\*\*)?:\s*(?:\*\*)?\s*`?([\w./-]+)/im) || [])[1] || (stk === 'nextjs-static' ? 'out' : stk === 'plain-html' ? '.' : 'dist')).replace(/\/$/, '');
    if (!ex(join(bo, 'index.html'))) bad.push(`no build output ${bo}/index.html for stack ${stk} (set "Build output:" in AGENTS.md if it differs)`);
    bad.push(...cohesion('tokens')); if (stk !== 'plain-html') need('package.json', 20);
  }
  if (n === 7) {
    const sc = files('private', /^score-\d+\.md$/).sort((a, b) => Number(a.match(/\d+/)) - Number(b.match(/\d+/))); if (!sc.length) bad.push('no private/score-N.md');
    const au = files('private', /^audit-\d+$/).sort((a, b) => Number(a.match(/\d+/)) - Number(b.match(/\d+/))); const last = au.length ? join('private', au[au.length - 1], 'report.json') : null;
    if (!last || !ex(last)) bad.push('no audit report (private/audit-N/report.json)');
    else if (!files(join('private', au[au.length - 1], 'states'), /\.png$/i).length) bad.push('no state screenshots: run audit-page.mjs with --states (hover, focus, open, last accordion item)');
    {
      const lastScore = sc.length ? sc[sc.length - 1] : null; const txt = lastScore ? readFileSync(join('private', lastScore), 'utf8') : '';
      for (const d of ['colour rhythm', 'spacing', 'type', 'card consistency', 'state coverage']) { const m = txt.match(new RegExp('Cohesion[ :|-]+' + d + '\\s*\\|\\s*(\\d+(?:\\.\\d+)?)', 'i')); if (!m) bad.push(`score file has no "Cohesion ${d} | <score> | evidence" line`); else if (Number(m[1]) < 8) bad.push(`Cohesion ${d} is ${m[1]}; ship threshold is 8`); }
    }
    { const rn = Math.max(0, ...sc.map(f => Number(f.match(/\d+/)[0]))); const dj = json(`private/detect-${rn}.json`); if (!dj || !Array.isArray(dj.findings)) bad.push(`private/detect-${rn}.json missing or has no findings[] (impeccable detect output; each finding { id, status: fixed|accepted, reason })`); else for (const f of dj.findings) { if (!['fixed', 'accepted'].includes(f.status)) bad.push(`detect finding ${f.id}: not fixed and not accepted`); else if (f.status === 'accepted' && !f.reason) bad.push(`detect finding ${f.id}: accepted without a written reason`); } }
    if (!pagesOpened()) {
      const firstSeq = id => { const r = receipts().find(x => x.id === id && x.status === 'ok' && !registryProblem(x)); return r ? r.seq : -1; }; for (const [a, why] of [['impeccable-critique-prepass', 'the pre-pass review'], ['brief-check-prepass', 'the brief check']]) { const fa = firstSeq(a), ft = firstSeq('impeccable-typeset-pass'); if (fa > -1 && ft > -1 && fa > ft) bad.push(`${why}: "${a}" must come before "impeccable-typeset-pass" (receipt order is checked)`); }
      for (let i = 1; i < PASS_ORDER.length; i++) bad.push(...orderBad(`impeccable-${PASS_ORDER[i - 1]}-pass`, `impeccable-${PASS_ORDER[i]}-pass`, 'the pass order'));
    }
    if (last && ex(last)) { const r = json(last); const f = r && r.floor ? Object.entries(r.floor).filter(([, v]) => v === 'FAIL').map(([k]) => k) : ['unreadable report']; if (f.length) bad.push('audit Floor failures: ' + f.join(', ')); }
  }
  if (n === 8) { bad.push(...orderBad('impeccable-clarify-finish', 'brief-check-clarify', 'clarify may reword but not add a claim, so the brief check runs AFTER it'), ...orderBad('impeccable-harden-finish', 'impeccable-clarify-finish', 'harden comes before clarify')); if (!files('private/export-shots', /\.png$/i).length) bad.push('private/export-shots/ has no screenshots of the exact export'); const e = json('private/EXPORT.json'); if (!e || !e.digest) bad.push('private/EXPORT.json is missing or has no digest: cut it with `node scripts/export-site.mjs` (it builds a clean checkout of HEAD into private/export/)'); else { bad.push(...exportProblems(e)); } if (e && e.digest) for (const k of ['checker', 'leftoverSweep', 'localSearch', 'lighthouse', 'contactRoute']) { const ck = e.checks && e.checks[k]; if (!ck || typeof ck !== 'object' || ck.status !== 'pass' || ck.digest !== e.digest) bad.push(`EXPORT.json checks.${k} is not "pass" for export digest ${String(e.digest).slice(0, 12)}`); } }
  if (n === 9) {
    { const e9 = json('private/EXPORT.json'); if (!e9 || !e9.digest) bad.push('private/EXPORT.json is missing: cut it with node scripts/export-site.mjs'); else bad.push(...exportProblems(e9)); }
    need('HANDOFF.md', 200); const ho = ex('HANDOFF.md') ? readFileSync('HANDOFF.md', 'utf8') : '';
    for (const k of ['Accepted findings', 'Assumptions', 'Open client items', 'Skipped or backfilled']) if (!new RegExp(k, 'i').test(ho)) bad.push(`HANDOFF.md has no "${k}" section`);
    const sk = ((ex('WORKFLOW.md') ? readFileSync('WORKFLOW.md', 'utf8') : '').match(/##\s*What we skipped and why\s*\n([\s\S]*?)(\n##\s|$)/i) || [])[1];
    if (sk === undefined) bad.push('WORKFLOW.md has no "## What we skipped and why" section'); else if (sk.replace(/\b(?:none|n\/a)\b|[-.\u2013\u2014()\s]/gi, '')) bad.push('WORKFLOW.md "What we skipped and why" is not empty; do the work or tell Hadi before handoff');
    { const hm = ex('docs/HANDOFF-MESSAGE.md') ? readFileSync('docs/HANDOFF-MESSAGE.md', 'utf8') : ''; if (!hm.trim()) bad.push('docs/HANDOFF-MESSAGE.md is missing (ONE short message to read aloud to the client, not a report)'); else { if (hm.split(/\s+/).filter(Boolean).length > 140) bad.push('docs/HANDOFF-MESSAGE.md is over 140 words; it is read aloud, not read'); if (/^\s*(\d+[.)]|[-*])\s.*\?\s*$/m.test(hm) || /\|.*\|/.test(hm)) bad.push('docs/HANDOFF-MESSAGE.md must be one short paragraph to read aloud: no list of questions and no table'); } }
    { const bf0 = json('private/brief-form.json'); const hl = ho.toLowerCase(); for (const a of (bf0 && bf0.assumed) || []) if (!hl.includes(a.toLowerCase().slice(0, 25))) bad.push(`HANDOFF.md does not list the ASSUMED fact "${a.slice(0, 50)}"`); }
    { const held = (wfText().match(/##\s*Held\s*\n([\s\S]*?)(\n##\s|$)/i) || [])[1] || ''; const open = held.split('\n').filter(l => /^\s*[-*]\s+\S/.test(l) && !/\[(done|dropped)\]/i.test(l)); if (open.length) bad.push(`WORKFLOW.md "## Held" still lists ${open.length} command(s) not done or dropped: ${open[0].trim().slice(0, 60)}`); }
    const bf = Object.values(doneMap()).filter(e => e.backfill && !e.predates).map(e => e.phase); if (bf.length) bad.push(`phases ${bf.join(', ')} were BACKFILLED, NOT VERIFIED; a project with a backfilled gate cannot reach phase 9. Re-do them with receipts (reopen the phase)`);
  }
  return bad;
}

const RED = s => `\x1b[31m${s}\x1b[0m`, YEL = s => `\x1b[33m${s}\x1b[0m`;
const approvedFiles = n => n === 3 && lane() === 'base' ? [] : n === 9 ? files('private/export-shots', /\.(png|jpe?g)$/i).map(f => 'private/export-shots/' + f) : n === 3 ? ['private/style-sheet.png'] : n === 5 ? [...files('private/mocks', /\.(png|jpe?g)$/i).map(f => 'private/mocks/' + f), ...files('private/populated', /\.(png|jpe?g)$/i).map(f => 'private/populated/' + f), ...files('private/sbs', /\.(png|jpe?g)$/i).map(f => 'private/sbs/' + f), ...files('private', /^rhythm-strip\.(png|jpe?g)$/i).map(f => 'private/' + f)] : [];
// The export record must describe the export artifact in private/export/ and the commit that is checked out (v0.6.1: built from a clean checkout of HEAD).
function exportProblems(e) {
  const out = [];
  if (e.exportDir && e.exportDir !== EXPORT_DIR) out.push(`EXPORT.json points to "${e.exportDir}" instead of ${EXPORT_DIR}/; cut the export again with \`node scripts/export-site.mjs\``);
  const cur = digestDir(EXPORT_DIR);
  if (!cur || !cur.files) out.push(`the export artifact ${EXPORT_DIR}/ is gone; cut it again with \`node scripts/export-site.mjs\``);
  else if (cur.digest !== e.digest) out.push(`the export artifact ${EXPORT_DIR}/ changed after the export was cut (digest ${cur.digest.slice(0, 12)} now, ${String(e.digest).slice(0, 12)} recorded). Run \`node scripts/export-site.mjs\` again and re-run the checks on that export`);
  if (cur && cur.files) { const cl = spawnSync('node', [join(dirname(fileURLToPath(import.meta.url)), 'check-links.mjs'), '--dist', EXPORT_DIR, '--out', 'private/export-links.json'], { encoding: 'utf8' }); if (cl.status !== 0) out.push(`the export ${EXPORT_DIR}/ does not match the scoped SITEMAP.json (missing in-scope pages, unlisted pages or links to missing pages): ${String(cl.stdout || cl.stderr).trim().split('\n').slice(1, 3).join(' ')}`); }
  const head = gitHead();
  if (head) {
    if (!e.commit || e.commit === 'no-git') out.push(`EXPORT.json has no real git commit while this is a git repo; cut the export again with \`node scripts/export-site.mjs\``);
    else if (!sameShip(e.commit, head)) out.push(`HEAD is ${head.slice(0, 10)} but the export was cut from ${String(e.commit).slice(0, 10)}; cut the export again from the commit you are releasing`);
  }
  return out;
}
// Full verification of a phase that was logged done: files, receipts, approved hashes.
function verifyDone(i, e, { forEarlier = false } = {}) {
  if (e.backfill) return []; // backfilled: nothing to verify, and status and phase 9 say so
  const b = verify(i);
  b.push(...verifyReceipts(i, { forEarlier }));
  if (e.exportDigest) {
    const x = json('private/EXPORT.json'); const cur = digestDir(EXPORT_DIR);
    if (!x || x.digest !== e.exportDigest) b.push(`the export changed after Hadi approved it (approved ${String(e.exportDigest).slice(0, 12)}, now ${x && x.digest ? String(x.digest).slice(0, 12) : 'none'}); get a new yes on the new export`);
    else if (!cur || cur.digest !== e.exportDigest) b.push(`the export artifact ${EXPORT_DIR}/ does not match what Hadi approved (approved ${String(e.exportDigest).slice(0, 12)}, on disk ${cur ? cur.digest.slice(0, 12) : 'none'}); cut a new export and get a new yes`);
  }
  if (e.approvedHashes) for (const [f, h] of Object.entries(e.approvedHashes)) { if (!ex(f)) b.push(`approved file ${f} is gone`); else if (sha(f) !== h) b.push(`${f} changed after Hadi approved it; the yes covered the older version. Get a new yes and re-run done ${i}`); }
  return b;
}

if (cmd === 'status') {
  const m = doneMap(); const rc = receipts();
  for (let i = 0; i < NAMES.length; i++) {
    const req = required(i); const ro = lastReopen(i);
    const have = req.filter(id => { const r = latest(id); return r && !receiptPredatesReopen(i, id, r, ro); }).length; const e = m[i];
    const tag = e ? (e.backfill && e.predates ? 'DONE*' : e.backfill ? RED('BACKFILLED, NOT VERIFIED') : 'DONE') : 'pending';
    console.log(`${tag.padEnd(e && e.backfill ? 36 : 7)} ${i}. ${NAMES[i]}  receipts ${have}/${req.length}${e && e.commit ? '  commit ' + e.commit : ''}${e && e.approved ? '  (approved: ' + e.approved + ')' : ''}${e && e.backfill ? RED('  backfill reason: ' + e.backfill) : ''}`);
  }
  { const old = Object.values(m).filter(e => e.backfill && e.predates).map(e => e.phase); if (old.length) console.log(YEL(`\n* Gate(s) ${old.join(', ')}: this project started before rule ${[...new Set(Object.values(m).filter(e => e.predates).map(e => e.predates))].join(', ')} existed, so they are marked supported and not re-run.`)); }
  const he = rc.filter(r => r.handEdit); if (he.length) { console.log(YEL('\nHand edits after a receipt (listed in the handoff):')); for (const r of he) console.log(`- ${r.id}: ${r.reason}`); }
  const vers = {}; for (const r of rc) if (r.version && r.version !== 'unknown') (vers[r.skill] ||= new Set()).add(r.version);
  for (const [k, v] of Object.entries(vers)) if (v.size > 1) console.log(YEL(`\nWARNING: ${k} changed version mid-project (${[...v].join(' -> ')}). Re-run the gates that used it.`));
  console.log(`\n${rc.length} receipts total.`);
} else if (cmd === 'check') {
  const n = Number(p); if (!Number.isInteger(n) || n < 0 || n >= NAMES.length) { console.log(`phase must be 0 to ${NAMES.length - 1}`); process.exit(2); }
  const m = doneMap(); const miss = [];
  for (let i = 0; i < n; i++) { if (!m[i]) { miss.push(`phase ${i} (${NAMES[i]}) is not logged done`); continue; } const b = verifyDone(i, m[i], { forEarlier: true }); if (b.length) miss.push(`phase ${i} outputs or receipts changed or removed: ${b.join('; ')}`); }
  if (n === 9 && Object.values(m).some(e => e.backfill && !e.predates)) miss.push('a backfilled gate exists: phase 9 refuses');
  if (n >= 6) for (const i of [3, 4, 5]) if (m[i] && m[i].backfill && !m[i].predates) miss.push(`phase ${i} (${NAMES[i]}) was BACKFILLED, NOT VERIFIED. The build may not start on an unverified look, sitemap or mock. Reopen it and redo it with receipts`);
  if (n > 0) miss.push(...stateProblems({}));
  if (miss.length) { console.log(`GATE CLOSED for phase ${n} (${NAMES[n] || ''}). Do not start it.\n- ` + miss.join('\n- ')); process.exit(1); }
  console.log(`GATE OPEN for phase ${n}`);
} else if (cmd === 'done') {
  const n = Number(p); if (!Number.isInteger(n) || n < 0 || n >= NAMES.length) { console.log(`phase must be 0 to ${NAMES.length - 1}`); process.exit(2); }
  const backfill = flag('--backfill'); const bad = backfill ? [] : verify(n);
  // A project that started before a rule existed may mark a gate as already supported: --backfill "<reason>" --predates <rule version>. Only allowed when the project was pinned on an older skill version, so it cannot be used to skip a rule on a new project. It does not shut the doors and is shown once in status.
  const predates = flag('--predates'); const pinned = (readState() || {}).skillVersion || '';
  const vnum = v => String(v).split('.').map(Number).reduce((a, x) => a * 1000 + (x || 0), 0);
  if (predates && !backfill) bad.push('--predates goes with --backfill "<reason>"');
  if (predates && backfill && !(pinned && pinned !== 'unknown' && vnum(pinned) < vnum(predates))) bad.push(`--predates ${predates}: this project was pinned on skill ${pinned || 'unknown'}, which is not older than ${predates}. A gate can only be marked as already supported when the project started before the rule existed`);
  if (n === 0 && !backfill) bad.push(...stateProblems({ init: true })); else if (n > 0) bad.push(...stateProblems({}));
  if (n >= 6 && !backfill) for (const i of [3, 4, 5]) if (doneMap()[i] && doneMap()[i].backfill && !doneMap()[i].predates) bad.push(`phase ${i} was BACKFILLED, NOT VERIFIED; reopen and redo it with receipts before phase ${n}`);
  if (!backfill) bad.push(...verifyReceipts(n)); else if (n === 9) bad.push('phase 9 cannot be backfilled');
  if (needsApproval(n) && !flag('--approved')) bad.push('this phase needs Hadi\'s explicit yes: pass --approved "<exact version he approved>"');
  if (needsApproval(n) && !flag('--approved-quote')) bad.push('log his own words with the yes: --approved-quote "<what he wrote, e.g. I think I approved it>" [--approved-ref "<date or message id>"]. A yes in words counts when a card was never tapped; a vague maybe ("don\'t do anything") is a HOLD, not a yes');
  if (needsApproval(n) && /\b(hold|pause|don.t do anything|do nothing|not yet|stop)\b/i.test(flag('--approved-quote', ''))) bad.push('the quoted words contain a hold ("' + flag('--approved-quote') + '"); get a clean yes first');
  const m = doneMap(); for (let i = 0; i < n; i++) { if (!m[i]) { bad.push(`earlier phase ${i} (${NAMES[i]}) is not logged done`); continue; } if (!m[i].backfill) { const b = verifyDone(i, m[i], { forEarlier: true }); if (b.length) bad.push(`earlier phase ${i} is no longer valid: ${b[0]}`); } }
  if (n === 9 && Object.values(m).some(e => e.backfill && !e.predates)) bad.push('a backfilled gate exists: phase 9 refuses');
  if (bad.length) { console.log(`NOT DONE: phase ${n} (${NAMES[n]}).\n- ` + bad.join('\n- ')); process.exit(1); }
  mkdirSync('private', { recursive: true });
  const approvedHashes = {}; for (const f of approvedFiles(n)) approvedHashes[f] = sha(f);
  const sec = json('SECTION-MAP.json'); const sectionSig = n === 5 && sec && sec.routes ? createHash('sha256').update(JSON.stringify(Object.entries(sec.routes).filter(([k]) => k === 'home').map(([k, v]) => [k, v.map(r => r.section_id)]))).digest('hex').slice(0, 16) : undefined;
  const entry = { event: 'done', phase: n, name: NAMES[n], at: new Date().toISOString(), commit: commit(), ...(n === 7 && !pagesOpened() ? { passDigest: passDigest() } : {}), approved: flag('--approved'), approvedQuote: flag('--approved-quote'), approvedRef: flag('--approved-ref'), approvedHashes: Object.keys(approvedHashes).length ? approvedHashes : undefined, sectionSig, exportDigest: n >= 8 ? ((json('private/EXPORT.json') || {}).digest || undefined) : undefined, exportCommit: n >= 8 ? ((json('private/EXPORT.json') || {}).commit || undefined) : undefined, note: flag('--note', ''), backfill: backfill || undefined, predates: backfill && predates ? predates : undefined, lane: n === 1 ? flag('--lane', 'scratch') : undefined };
  appendFileSync(LOG, JSON.stringify(entry) + '\n');
  if (ex('WORKFLOW.md')) appendFileSync('WORKFLOW.md', `\n- ${entry.at.slice(0, 10)} phase ${n} (${NAMES[n]}) ${backfill ? 'BACKFILLED, NOT VERIFIED (' + backfill + ')' : 'verified done with receipts'}; commit ${entry.commit}${entry.approved ? '; Hadi approved: ' + entry.approved : ''}${entry.note ? '; ' + entry.note : ''}`);
  console.log(`logged: phase ${n} (${NAMES[n]}) ${backfill ? RED('BACKFILLED, NOT VERIFIED') : 'done'}`);
} else if (cmd === 'guard') {
  // A guest agent (Codex, Gemini) works in a git worktree, where the git-ignored private/ folder does not exist. Read the gate log from the main checkout.
  if (!ex(LOG)) { const g = spawnSync('git', ['rev-parse', '--git-common-dir'], { encoding: 'utf8' }); if (g.status === 0) { const root = resolve(process.cwd(), g.stdout.trim(), '..'); if (existsSync(join(root, LOG))) process.chdir(root); } }
  // Enforced at the doors: run by the pre-push hook, the `prebuild` script and before merge (see scripts/install-hooks.mjs).
  const door = p; const m = doneMap(); const miss = [];
  const need = door === 'merge' ? 10 : (lane() === 'base' ? 5 : 6);
  if (door === 'build' && (process.env.CI || process.env.CF_PAGES)) { console.log('guard build: running in CI (private/ is not there). The merge door (gate.mjs guard merge) is the enforcement; skipping here'); process.exit(0); }
  for (let i = 0; i < need; i++) { if (!m[i]) { miss.push(`phase ${i} (${NAMES[i]}) is not logged done`); continue; } const b = verifyDone(i, m[i], { forEarlier: door === 'merge' ? i < need - 1 : true }); if (b.length) miss.push(`phase ${i}: ${b[0]}`); }
  if (door === 'merge') for (const [i, e] of Object.entries(m)) if (e.backfill && !e.predates) miss.push(`phase ${i} is BACKFILLED, NOT VERIFIED`);
  if (door !== 'merge') for (const i of [3, 4, 5]) if (m[i] && m[i].backfill && !m[i].predates) miss.push(`phase ${i} was BACKFILLED; the build door stays shut`);
  if (door === 'push') { let d = spawnSync('git', ['diff', '--name-only', '@{upstream}...HEAD'], { encoding: 'utf8' }); if (d.status !== 0) d = spawnSync('git', ['diff', '--name-only', 'origin/HEAD...HEAD'], { encoding: 'utf8' }); if (d.status !== 0) d = spawnSync('git', ['show', '--name-only', '--pretty=', 'HEAD'], { encoding: 'utf8' }); const touched = d.status === 0 ? d.stdout.split('\n').some(f => /^(src|public)\//.test(f)) : true; if (!touched) { console.log('guard push: no site files in this push, open'); process.exit(0); } }
  if (!['build', 'push', 'merge'].includes(door)) { console.log('usage: gate.mjs guard build|push|merge'); process.exit(2); }
  miss.push(...stateProblems({}));
  if (miss.length) { console.log(`GUARD ${door.toUpperCase()} CLOSED. The workflow has not earned this step.\n- ` + miss.join('\n- ')); process.exit(1); }
  console.log(`guard ${door} open`);
} else if (cmd === 'export-check') {
  // The release check on its own (CI can run it): does the build on disk match the export record and the checked-out commit?
  const e = json('private/EXPORT.json'); const bad = !e || !e.digest ? ['private/EXPORT.json is missing: cut it with node scripts/export-site.mjs'] : exportProblems(e);
  const m9 = doneMap()[9]; if (!m9 || !m9.exportDigest) bad.push('Hadi\'s approval of an export is not logged (gate 9 done with the export digest): nothing is approved for release'); else if (e && e.digest !== m9.exportDigest) bad.push(`the export is not the one Hadi approved (approved ${String(m9.exportDigest).slice(0, 12)}, now ${String(e.digest).slice(0, 12)})`);
  if (bad.length) { console.log('EXPORT CHECK FAIL\n- ' + bad.join('\n- ')); process.exit(1); } console.log('export check ok: ' + e.digest.slice(0, 12));
} else if (cmd === 'pages-open') {
  // Home first is the default. The rest of the site starts only when Hadi approved Home WITH the client's feedback in hand.
  const q = flag('--approved-quote'); const m = doneMap(); const bad = [];
  if (!m[9]) bad.push('Home is not finished: gate 9 (handoff) is not logged done. Home first, then the other pages');
  else { const b = verifyDone(9, m[9]); if (b.length) bad.push('gate 9 is no longer valid: ' + b[0]); }
  { const pp = passProofProblem(); if (pp) bad.push('Home :pass is not recorded complete: ' + pp); }
  if (!q) bad.push('needs Hadi\'s own words that Home is approved with the client\'s feedback in hand: --approved-quote "<his words>" --feedback "<what the client said, or none yet>"');
  else if (/\b(hold|pause|don.t do anything|do nothing|not yet|stop)\b/i.test(q)) bad.push('the quoted words contain a hold; get a clean yes first');
  if (!flag('--feedback')) bad.push('needs --feedback "<the client\'s feedback on Home>" (write "none yet" only if Hadi says so)');
  if (!homeFirst()) bad.push('SCOPE.md already says Scope: full');
  if (bad.length) { console.log('PAGES NOT OPEN\n- ' + bad.join('\n- ')); process.exit(1); }
  const sc = ex('SCOPE.md') ? readFileSync('SCOPE.md', 'utf8') : ''; writeFileSync('SCOPE.md', (/Scope:\s*home-first/i.test(sc) ? sc.replace(/Scope:\s*home-first/i, 'Scope: full') : sc.replace(/\n?$/, '\n') + 'Scope: full\n'));
  mkdirSync('private', { recursive: true });
  for (const i of [4, 6, 7, 8, 9]) appendFileSync(LOG, JSON.stringify({ event: 'reopen', phase: i, at: new Date().toISOString(), note: 'pages-open' }) + '\n');
  appendFileSync(LOG, JSON.stringify({ event: 'pages-open', at: new Date().toISOString(), commit: commit(), approvedQuote: q, feedback: flag('--feedback') }) + '\n');
  if (ex('WORKFLOW.md')) appendFileSync('WORKFLOW.md', `\n- ${new Date().toISOString().slice(0, 10)} pages open (Scope: full); Hadi: "${q}"; client feedback: ${flag('--feedback')}; gates 4 and 6 to 9 reopened for the new pages only (Home's mock approval, gate 5, stays valid; the other pages are built from the same design) (Home receipts stay valid)`);
  console.log('pages open: Scope: full. Build the other pages from the same design, structure, tokens and components (no redesign per page).');
} else if (cmd === 'reopen') {
  mkdirSync('private', { recursive: true });
  appendFileSync(LOG, JSON.stringify({ event: 'reopen', phase: Number(p), at: new Date().toISOString(), note: flag('--note', '') }) + '\n'); console.log('reopened', p);
} else { console.log('usage: gate.mjs status | export-check | check <n> | done <n> [--approved v --approved-quote "his words"] [--note t] [--lane l] [--backfill "reason"] | guard build|push|merge | pages-open --approved-quote ".." --feedback ".." | reopen <n>'); process.exit(2); }
