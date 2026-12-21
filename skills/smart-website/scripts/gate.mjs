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
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const HERE = dirname(fileURLToPath(import.meta.url));
const cohesion = mode => { const r = spawnSync('node', [join(HERE, 'check-cohesion.mjs'), mode], { encoding: 'utf8' }); return r.status === 0 ? [] : r.stdout.split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2)); };
const [cmd, p, ...rest] = process.argv.slice(2);
const flag = (n, d) => { const i = rest.indexOf(n); return i > -1 ? rest[i + 1] : d; };
const LOG = 'private/phase-log.jsonl';
const readLog = () => existsSync(LOG) ? readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
const doneMap = () => { const m = {}; for (const e of readLog()) { if (e.event === 'done') m[e.phase] = e; if (e.event === 'reopen') delete m[e.phase]; } return m; };
const lane = () => { const m = doneMap(); return (m[1] && m[1].lane) || flag('--lane', 'scratch'); };
const ex = f => existsSync(f), size = f => ex(f) ? statSync(f).size : 0;
const files = (d, re) => ex(d) ? readdirSync(d).filter(f => re.test(f)) : [];
const json = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
const NAMES = ['Setup check', 'Lane', 'Interview, research, brief.md', 'Init, look, style sheet, DESIGN.md', 'Reference, sitemap, content, section map', 'Mock and assets (visual approval)', 'Build', 'Score and fix loop', 'Finish on one export', 'Handoff'];
const NEEDS_APPROVAL = new Set([3, 5, 9]);


const sha = f => createHash('sha256').update(readFileSync(f)).digest('hex');
const RD = 'private/receipts';
const receipts = () => files(RD, /^\d+-.*\.json$/).sort().map(f => { try { return JSON.parse(readFileSync(join(RD, f), 'utf8')); } catch { return null; } }).filter(Boolean);
const latest = id => receipts().filter(r => r.id === id && r.status === 'ok').pop();
const commit = () => { const r = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : 'no-git'; };
const pages = () => { const sm = json('SITEMAP.json'); return sm && Array.isArray(sm.pages) ? sm.pages.map(p => ((p.slug || 'home').replace(/^\/|\/$/g, '') || 'home').replace(/\//g, '-')) : ['home']; };
const lastRound = () => Math.max(0, ...files('private', /^score-\d+\.md$/).map(f => Number(f.match(/\d+/)[0])));
// Receipt ids each phase needs (ids are set by --id when the receipt is made).
function required(n) {
  const L = lane();
  switch (n) {
    case 0: return ['tool-check'];
    case 1: return ['lane'];
    case 2: return ['research-competitors', ...(L === 'reference' ? ['reference-breakdown'] : [])];
    case 3: return ['impeccable-init', 'impeccable-shape-site', 'impeccable-document', 'style-sheet-image'];
    case 4: return ['sitemap-builder', 'website-pass', 'rhythm'];
    case 5: return ['mock-images', 'assets', 'approval'];
    case 6: return [...pages().map(p => `impeccable-shape-${p}`), 'impeccable-extract', 'build', 'lint-tokens'];
    case 7: { const n7 = lastRound() || 1; return [`detect-${n7}`, `audit-page-${n7}`, `critique-${n7}`, `score-${n7}`, `check-rhythm-${n7}`, `check-buttons-${n7}`, `lint-tokens-${n7}`]; }
    case 8: return ['impeccable-polish', 'impeccable-harden', 'impeccable-clarify', 'lint-tokens-final', 'checker', 'lighthouse', 'contact-test', 'export'];
    case 9: return ['handoff'];
    default: return [];
  }
}
function verifyReceipts(n) {
  const bad = [];
  for (const id of required(n)) {
    const r = latest(id);
    if (!r) { bad.push(`missing receipt "${id}" (node scripts/run-skill.mjs ... --id ${id}); a file existing is not proof the step ran`); continue; }
    for (const w of r.writes || []) {
      if (!ex(w.path)) bad.push(`receipt "${id}": output ${w.path} is gone`);
      else if (sha(w.path) !== w.sha256) bad.push(`receipt "${id}": ${w.path} was edited after the receipt (hash differs). Re-run the owner skill, or make a new receipt with --reason "<why>"`);
    }
  }
  return bad;
}

// Returns an array of problems; empty means the phase outputs are present and valid.
function verify(n) {
  const L = lane(); const bad = []; const need = (f, min = 1) => { if (size(f) < min) bad.push(`missing or empty: ${f}`); };
  if (n === 0) {
    need('WORKFLOW.md', 40);
    const ag = ex('AGENTS.md') ? readFileSync('AGENTS.md', 'utf8') : ''; const wf = ex('WORKFLOW.md') ? readFileSync('WORKFLOW.md', 'utf8') : '';
    const sm = ag.match(/^\s*(?:\*\*)?Stack(?:\*\*)?:\s*`?([\w-]+)/im);
    if (!sm) bad.push('AGENTS.md has no "Stack:" line (astro-static is the default for new sites; an existing repo must declare the stack it really has)');
    else {
      const pk = json('package.json'); const deps = pk ? { ...(pk.dependencies || {}), ...(pk.devDependencies || {}) } : {};
      const real = deps.astro ? 'astro-static' : deps.next ? 'nextjs-static' : pk ? 'other' : 'none';
      const decl = sm[1].toLowerCase();
      if (real !== 'none' && real !== 'other' && decl !== real) bad.push(`stack mismatch: AGENTS.md says "${decl}" but package.json has ${real === 'astro-static' ? 'astro' : 'next'}. Check the real repo, then fix the line (or get Hadi's yes to migrate with modules/stack-migrate) and log it in WORKFLOW.md`);
      if (real === 'none' && decl !== 'astro-static' && decl !== 'plain-html') bad.push('new project with no package.json: Stack must be astro-static (default) or plain-html');
    }
    if (!/Council seats:\s*\S+/i.test(wf)) bad.push('WORKFLOW.md has no "Council seats:" line (record which seats really work on the PC, for example "codex ok, gemini missing")');
  }
  if (n === 1) { need('WORKFLOW.md', 40); if (!/Lane:\s*(base|reference|scratch|template)/i.test(ex('WORKFLOW.md') ? readFileSync('WORKFLOW.md', 'utf8') : '')) bad.push('WORKFLOW.md has no "Lane:" line'); }
  if (n === 2) {
    need('brief.md', 800); need('private/COMPETITORS.md', 200);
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
  if (n === 3) {
    need('PRODUCT.md', 200); need('private/style-sheet.html', 500); need('DESIGN.md', 300);
    const dd = ex('DESIGN.md') ? readFileSync('DESIGN.md', 'utf8') : '';
    for (const t of ['--s-dark', '--s-light', '--s-tint', '--s-band', '--s-image']) if (!dd.includes(t)) bad.push(`DESIGN.md does not define surface token ${t}`);
    for (const t of ['--container', '--space-1', '--space-4']) if (!dd.includes(t)) bad.push(`DESIGN.md does not define ${t} (one container width, 12 columns, 4 spacing steps)`);
    if (!/^---[\s\S]*?tokens:[\s\S]*?---/.test(dd)) bad.push('DESIGN.md has no frontmatter with a tokens: block (the source of truth; CSS :root is checked against it by lint-tokens)');
    need('private/style-sheet.png', 1000);
    if (!/card/i.test(dd)) bad.push('DESIGN.md has no card component spec (one card: image ratio, icon slot, title, 2 lines, one action)');
  }
  if (n === 4) {
    need('SCOPE.md', 100); need('content/site.json', 20); need('SITEMAP.json', 50); need('SECTION-MAP.json', 50); need('RHYTHM.md', 40);
    const rs = ex('private/REQUIRED-SECTIONS.md') ? readFileSync('private/REQUIRED-SECTIONS.md', 'utf8') : '';
    if (!/Signed off:\s*yes/i.test(rs)) bad.push('private/REQUIRED-SECTIONS.md is missing or has no "Signed off: yes" line');
    if (ex('RHYTHM.md') && ex('SECTION-MAP.json')) bad.push(...cohesion('rhythm'), ...cohesion('fluff'));
    const sm = json('SITEMAP.json'), sec = json('SECTION-MAP.json');
    if (!sm || !Array.isArray(sm.pages) || !sm.pages.length) bad.push('SITEMAP.json has no pages[]');
    else if (!sec || typeof sec.routes !== 'object') bad.push('SECTION-MAP.json needs { "routes": { "<slug>": [ { "section_id", "component", "variant", "source": "reference|base|new", "mobile" } ] } }');
    else for (const pg of (/Scope:\s*home-first/i.test(ex('SCOPE.md') ? readFileSync('SCOPE.md', 'utf8') : '') ? sm.pages.filter(p => !p.slug || /^\/?(home)?\/?$/.test(p.slug)) : sm.pages)) {
      const slug = (pg.slug || 'home').replace(/^\/|\/$/g, '') || 'home';
      const cf = `content/${slug}.json`; if (!ex(cf) && !(slug === 'home' && ex('content/home.json'))) bad.push(`no content file for page "${slug}" (${cf})`);
      const rows = sec.routes[slug] || sec.routes[pg.slug]; if (!rows || !rows.length) { bad.push(`SECTION-MAP.json has no sections for page "${slug}"`); continue; }
      for (const s of (pg.sections || [])) if (!rows.some(r => r.section_id === s.id)) bad.push(`page "${slug}": section "${s.id}" has no entry in SECTION-MAP.json`);
      for (const r of rows) if (typeof r.word_budget !== 'number' || !Array.isArray(r.elements)) bad.push(`page "${slug}": section-map row ${r.section_id} needs word_budget (number) and elements (array: headline, one line, one proof, one action)`);
      for (const r of rows) if (!r.component || !r.source) bad.push(`page "${slug}": section-map row ${r.section_id} needs component and source`);
    }
  }
  if (n === 5) {
    if (L === 'base') { if (!files('private/populated', /\.(png|jpe?g)$/i).length) bad.push('no populated screenshots in private/populated/'); }
    else if (!files('private/mocks', /\.(png|jpe?g)$/i).length) bad.push('no mock images in private/mocks/');
    need('private/ASSET-MANIFEST.json', 10); need('private/CUT-LOG.md', 40);
    { const sec0 = json('SECTION-MAP.json'); const nHome = sec0 && sec0.routes && (sec0.routes.home || []).length; const sbs = files('private/sbs', /\.(png|jpe?g)$/i); if (!sbs.filter(f => /1440/.test(f)).length || !sbs.filter(f => /390/.test(f)).length || (nHome && sbs.filter(f => /1440/.test(f)).length < nHome) || (nHome && sbs.filter(f => /390/.test(f)).length < nHome)) bad.push('private/sbs/ needs one reference-beside-build image per Home section at 1440 and at 390 (file names contain 1440 or 390)');
      const l5 = readLog().filter(e => e.event === 'done' && e.phase === 5).pop(); const sig = sec0 && sec0.routes ? createHash('sha256').update(JSON.stringify(Object.entries(sec0.routes).map(([k, v]) => [k, v.map(r => r.section_id)]))).digest('hex').slice(0, 16) : ''; if (l5 && l5.sectionSig && l5.sectionSig !== sig) bad.push('the section order or count changed after Hadi approved the mocks; the approval no longer applies. Reopen phase 5 and get a new yes'); }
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
  if (n === 6) { if (!ex('dist/index.html') && !ex('out/index.html') && !ex('.next')) bad.push('no build output (out/index.html or dist/index.html)'); bad.push(...cohesion('tokens')); need('package.json', 20); }
  if (n === 7) {
    const sc = files('private', /^score-\d+\.md$/); if (!sc.length) bad.push('no private/score-N.md');
    const au = files('private', /^audit-/).sort(); const last = au.length ? join('private', au[au.length - 1], 'report.json') : null;
    if (!last || !ex(last)) bad.push('no audit report (private/audit-N/report.json)');
    else if (!files(join('private', au[au.length - 1], 'states'), /\.png$/i).length) bad.push('no state screenshots: run audit-page.mjs with --states (hover, focus, open, last accordion item)');
    {
      const lastScore = sc.sort((a, b) => Number(a.match(/\d+/)) - Number(b.match(/\d+/))).pop(); const txt = lastScore ? readFileSync(join('private', lastScore), 'utf8') : '';
      for (const d of ['colour rhythm', 'spacing', 'type', 'card consistency', 'state coverage']) { const m = txt.match(new RegExp('Cohesion[ :|-]+' + d + '\\s*\\|\\s*(\\d+(?:\\.\\d+)?)', 'i')); if (!m) bad.push(`score file has no "Cohesion ${d} | <score> | evidence" line`); else if (Number(m[1]) < 8) bad.push(`Cohesion ${d} is ${m[1]}; ship threshold is 8`); }
    }
    { const rn = Math.max(0, ...sc.map(f => Number(f.match(/\d+/)[0]))); const dj = json(`private/detect-${rn}.json`); if (!dj || !Array.isArray(dj.findings)) bad.push(`private/detect-${rn}.json missing or has no findings[] (impeccable detect output; each finding { id, status: fixed|accepted, reason })`); else for (const f of dj.findings) { if (!['fixed', 'accepted'].includes(f.status)) bad.push(`detect finding ${f.id}: not fixed and not accepted`); else if (f.status === 'accepted' && !f.reason) bad.push(`detect finding ${f.id}: accepted without a written reason`); } }
    if (last && ex(last)) { const r = json(last); const f = r && r.floor ? Object.entries(r.floor).filter(([, v]) => v === 'FAIL').map(([k]) => k) : ['unreadable report']; if (f.length) bad.push('audit Floor failures: ' + f.join(', ')); }
  }
  if (n === 8) { if (!files('private/export-shots', /\.png$/i).length) bad.push('private/export-shots/ has no screenshots of the exact export'); const e = json('private/EXPORT.json'); if (!e || !e.id) bad.push('private/EXPORT.json needs {"id": "<commit or build hash>", "checks": {...}}'); else for (const k of ['checker', 'leftoverSweep', 'localSearch', 'lighthouse', 'contactRoute']) if (!e.checks || e.checks[k] !== 'pass') bad.push(`EXPORT.json checks.${k} is not "pass"`); }
  if (n === 9) {
    need('HANDOFF.md', 200); const ho = ex('HANDOFF.md') ? readFileSync('HANDOFF.md', 'utf8') : '';
    for (const k of ['Accepted findings', 'Assumptions', 'Open client items', 'Skipped or backfilled']) if (!new RegExp(k, 'i').test(ho)) bad.push(`HANDOFF.md has no "${k}" section`);
    const sk = ((ex('WORKFLOW.md') ? readFileSync('WORKFLOW.md', 'utf8') : '').match(/##\s*What we skipped and why\s*\n([\s\S]*?)(\n##\s|$)/i) || [])[1];
    if (sk === undefined) bad.push('WORKFLOW.md has no "## What we skipped and why" section'); else if (sk.replace(/none|n\/a|-|\s/gi, '')) bad.push('WORKFLOW.md "What we skipped and why" is not empty; do the work or tell Hadi before handoff');
    const bf = Object.values(doneMap()).filter(e => e.backfill).map(e => e.phase); if (bf.length) bad.push(`phases ${bf.join(', ')} were BACKFILLED, NOT VERIFIED; a project with a backfilled gate cannot reach phase 9. Re-do them with receipts (reopen the phase)`);
  }
  return bad;
}

const RED = s => `\x1b[31m${s}\x1b[0m`, YEL = s => `\x1b[33m${s}\x1b[0m`;
const approvedFiles = n => n === 3 ? ['private/style-sheet.png'] : n === 5 ? [...files('private/mocks', /\.(png|jpe?g)$/i).map(f => 'private/mocks/' + f), ...files('private/populated', /\.(png|jpe?g)$/i).map(f => 'private/populated/' + f), ...files('private/sbs', /\.(png|jpe?g)$/i).map(f => 'private/sbs/' + f), ...files('private', /^rhythm-strip\.(png|jpe?g)$/i).map(f => 'private/' + f)] : [];
// Full verification of a phase that was logged done: files, receipts, approved hashes.
function verifyDone(i, e) {
  if (e.backfill) return []; // backfilled: nothing to verify, and status and phase 9 say so
  const b = verify(i);
  b.push(...verifyReceipts(i));
  if (e.approvedHashes) for (const [f, h] of Object.entries(e.approvedHashes)) { if (!ex(f)) b.push(`approved file ${f} is gone`); else if (sha(f) !== h) b.push(`${f} changed after Hadi approved it; the yes covered the older version. Get a new yes and re-run done ${i}`); }
  return b;
}

if (cmd === 'status') {
  const m = doneMap(); const rc = receipts();
  for (let i = 0; i < NAMES.length; i++) {
    const req = required(i); const have = req.filter(id => latest(id)).length; const e = m[i];
    const tag = e ? (e.backfill ? RED('BACKFILLED, NOT VERIFIED') : 'DONE') : 'pending';
    console.log(`${tag.padEnd(e && e.backfill ? 36 : 7)} ${i}. ${NAMES[i]}  receipts ${have}/${req.length}${e && e.commit ? '  commit ' + e.commit : ''}${e && e.approved ? '  (approved: ' + e.approved + ')' : ''}${e && e.backfill ? RED('  backfill reason: ' + e.backfill) : ''}`);
  }
  const he = rc.filter(r => r.handEdit); if (he.length) { console.log(YEL('\nHand edits after a receipt (listed in the handoff):')); for (const r of he) console.log(`- ${r.id}: ${r.reason}`); }
  const vers = {}; for (const r of rc) if (r.version && r.version !== 'unknown') (vers[r.skill] ||= new Set()).add(r.version);
  for (const [k, v] of Object.entries(vers)) if (v.size > 1) console.log(YEL(`\nWARNING: ${k} changed version mid-project (${[...v].join(' -> ')}). Re-run the gates that used it.`));
  console.log(`\n${rc.length} receipts total.`);
} else if (cmd === 'check') {
  const n = Number(p); const m = doneMap(); const miss = [];
  for (let i = 0; i < n; i++) { if (!m[i]) { miss.push(`phase ${i} (${NAMES[i]}) is not logged done`); continue; } const b = verifyDone(i, m[i]); if (b.length) miss.push(`phase ${i} outputs or receipts changed or removed: ${b.join('; ')}`); }
  if (n === 9 && Object.values(m).some(e => e.backfill)) miss.push('a backfilled gate exists: phase 9 refuses');
  if (miss.length) { console.log(`GATE CLOSED for phase ${n} (${NAMES[n] || ''}). Do not start it.\n- ` + miss.join('\n- ')); process.exit(1); }
  console.log(`GATE OPEN for phase ${n}`);
} else if (cmd === 'done') {
  const n = Number(p); const backfill = flag('--backfill'); const bad = backfill ? [] : verify(n);
  if (!backfill) bad.push(...verifyReceipts(n)); else if (n === 9) bad.push('phase 9 cannot be backfilled');
  if (NEEDS_APPROVAL.has(n) && !flag('--approved')) bad.push('this phase needs Hadi\'s explicit yes: pass --approved "<exact version he approved>"');
  const m = doneMap(); for (let i = 0; i < n; i++) { if (!m[i]) { bad.push(`earlier phase ${i} (${NAMES[i]}) is not logged done`); continue; } if (!m[i].backfill) { const b = verifyReceipts(i); if (b.length) bad.push(`earlier phase ${i} has no valid receipts: ${b[0]}`); } }
  if (n === 9 && Object.values(m).some(e => e.backfill)) bad.push('a backfilled gate exists: phase 9 refuses');
  if (bad.length) { console.log(`NOT DONE: phase ${n} (${NAMES[n]}).\n- ` + bad.join('\n- ')); process.exit(1); }
  mkdirSync('private', { recursive: true });
  const approvedHashes = {}; for (const f of approvedFiles(n)) approvedHashes[f] = sha(f);
  const sec = json('SECTION-MAP.json'); const sectionSig = n === 5 && sec && sec.routes ? createHash('sha256').update(JSON.stringify(Object.entries(sec.routes).map(([k, v]) => [k, v.map(r => r.section_id)]))).digest('hex').slice(0, 16) : undefined;
  const entry = { event: 'done', phase: n, name: NAMES[n], at: new Date().toISOString(), commit: commit(), approved: flag('--approved'), approvedHashes: Object.keys(approvedHashes).length ? approvedHashes : undefined, sectionSig, note: flag('--note', ''), backfill: backfill || undefined, lane: n === 1 ? flag('--lane', 'scratch') : undefined };
  appendFileSync(LOG, JSON.stringify(entry) + '\n');
  if (ex('WORKFLOW.md')) appendFileSync('WORKFLOW.md', `\n- ${entry.at.slice(0, 10)} phase ${n} (${NAMES[n]}) ${backfill ? 'BACKFILLED, NOT VERIFIED (' + backfill + ')' : 'verified done with receipts'}; commit ${entry.commit}${entry.approved ? '; Hadi approved: ' + entry.approved : ''}${entry.note ? '; ' + entry.note : ''}`);
  console.log(`logged: phase ${n} (${NAMES[n]}) ${backfill ? RED('BACKFILLED, NOT VERIFIED') : 'done'}`);
} else if (cmd === 'reopen') {
  appendFileSync(LOG, JSON.stringify({ event: 'reopen', phase: Number(p), at: new Date().toISOString(), note: flag('--note', '') }) + '\n'); console.log('reopened', p);
} else { console.log('usage: gate.mjs status | check <n> | done <n> [--approved v] [--note t] [--lane l] [--backfill "reason"] | reopen <n>'); process.exit(2); }
