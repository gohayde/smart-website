#!/usr/bin/env node
// Hard phase gates. Why: the workflow once jumped to build without the sitemap and section map. Every phase now
// has required output files; a phase is only "done" when they exist and pass checks, and a later phase refuses to start
// until all earlier phases are logged done. Run from the project root.
//   node gate.mjs status
//   node gate.mjs check <phase>                    exit 1 and list what is missing if any earlier phase is not verified done
//   node gate.mjs done <phase> [--approved "<version or file>"] [--note "text"] [--lane base|reference|scratch]
// The log is private/phase-log.jsonl (append only) and a line is added to WORKFLOW.md under "## Change log".
import { existsSync, readFileSync, appendFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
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
    if (!json('docs/onboarding.json')) bad.push('docs/onboarding.json missing or not valid JSON');
    if (L === 'reference') {
      need('private/reference/BREAKDOWN.md', 300);
      const bd = ex('private/reference/BREAKDOWN.md') ? readFileSync('private/reference/BREAKDOWN.md', 'utf8') : '';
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
    else for (const pg of sm.pages) {
      const slug = (pg.slug || 'home').replace(/^\/|\/$/g, '') || 'home';
      const cf = `content/${slug}.json`; if (!ex(cf) && !(slug === 'home' && ex('content/home.json'))) bad.push(`no content file for page "${slug}" (${cf})`);
      const rows = sec.routes[slug] || sec.routes[pg.slug]; if (!rows || !rows.length) { bad.push(`SECTION-MAP.json has no sections for page "${slug}"`); continue; }
      for (const s of (pg.sections || [])) if (!rows.some(r => r.section_id === s.id)) bad.push(`page "${slug}": section "${s.id}" has no entry in SECTION-MAP.json`);
      for (const r of rows) if (!r.component || !r.source) bad.push(`page "${slug}": section-map row ${r.section_id} needs component and source`);
    }
  }
  if (n === 5) {
    if (L === 'base') { if (!files('private/populated', /\.(png|jpe?g)$/i).length) bad.push('no populated screenshots in private/populated/'); }
    else if (!files('private/mocks', /\.(png|jpe?g)$/i).length) bad.push('no mock images in private/mocks/');
    need('private/ASSET-MANIFEST.json', 10); need('private/CUT-LOG.md', 40);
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
    if (last && ex(last)) { const r = json(last); const f = r && r.floor ? Object.entries(r.floor).filter(([, v]) => v === 'FAIL').map(([k]) => k) : ['unreadable report']; if (f.length) bad.push('audit Floor failures: ' + f.join(', ')); }
  }
  if (n === 8) { const e = json('private/EXPORT.json'); if (!e || !e.id) bad.push('private/EXPORT.json needs {"id": "<commit or build hash>", "checks": {...}}'); else for (const k of ['checker', 'leftoverSweep', 'localSearch', 'lighthouse', 'contactRoute']) if (!e.checks || e.checks[k] !== 'pass') bad.push(`EXPORT.json checks.${k} is not "pass"`); }
  if (n === 9) need('HANDOFF.md', 200);
  return bad;
}

if (cmd === 'status') {
  const m = doneMap(); for (let i = 0; i < NAMES.length; i++) console.log(`${m[i] ? 'DONE   ' : 'pending'} ${i}. ${NAMES[i]}${m[i] && m[i].approved ? '  (approved: ' + m[i].approved + ')' : ''}`);
} else if (cmd === 'check') {
  const n = Number(p); const m = doneMap(); const miss = [];
  for (let i = 0; i < n; i++) { if (!m[i]) { miss.push(`phase ${i} (${NAMES[i]}) is not logged done`); continue; } const b = verify(i); if (b.length) miss.push(`phase ${i} outputs changed or removed: ${b.join('; ')}`); }
  if (miss.length) { console.log(`GATE CLOSED for phase ${n} (${NAMES[n] || ''}). Do not start it.\n- ` + miss.join('\n- ')); process.exit(1); }
  console.log(`GATE OPEN for phase ${n}`);
} else if (cmd === 'done') {
  const n = Number(p); const bad = verify(n);
  if (n === 1 && flag('--lane')) { /* lane stored below */ }
  if (NEEDS_APPROVAL.has(n) && !flag('--approved')) bad.push('this phase needs Hadi\'s explicit yes: pass --approved "<exact version he approved>"');
  const m = doneMap(); for (let i = 0; i < n; i++) if (!m[i]) bad.push(`earlier phase ${i} (${NAMES[i]}) is not logged done`);
  if (bad.length) { console.log(`NOT DONE: phase ${n} (${NAMES[n]}).\n- ` + bad.join('\n- ')); process.exit(1); }
  mkdirSync('private', { recursive: true });
  const entry = { event: 'done', phase: n, name: NAMES[n], at: new Date().toISOString(), approved: flag('--approved'), note: flag('--note', ''), lane: n === 1 ? flag('--lane', 'scratch') : undefined };
  appendFileSync(LOG, JSON.stringify(entry) + '\n');
  if (ex('WORKFLOW.md')) appendFileSync('WORKFLOW.md', `\n- ${entry.at.slice(0, 10)} phase ${n} (${NAMES[n]}) verified done${entry.approved ? '; Hadi approved: ' + entry.approved : ''}${entry.note ? '; ' + entry.note : ''}`);
  console.log(`logged: phase ${n} (${NAMES[n]}) done`);
} else if (cmd === 'reopen') {
  appendFileSync(LOG, JSON.stringify({ event: 'reopen', phase: Number(p), at: new Date().toISOString(), note: flag('--note', '') }) + '\n'); console.log('reopened', p);
} else { console.log('usage: gate.mjs status | check <n> | done <n> [--approved v] [--note t] [--lane l] | reopen <n>'); process.exit(2); }
