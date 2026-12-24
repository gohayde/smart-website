#!/usr/bin/env node
// Cohesion checks. Why: on the Rambrij build sections butted against each other with unrelated backgrounds,
// raw hex colours drifted per section, and sections piled up extras. These rules are now machine-checked.
//   node check-cohesion.mjs rhythm              RHYTHM.md and SECTION-MAP.json use only DESIGN.md surfaces and obey rhythm rules
//   node check-cohesion.mjs tokens [--src src]  DESIGN.md defines at least 3 --s-<name> surfaces (or legacy 5/colors); section CSS has no raw hex colours
//   node check-cohesion.mjs fluff               max 4 elements per section (headline, support, proof, action) unless extra_reason
//   node check-cohesion.mjs all
// Run from the project root. Exit 1 on any failure, one problem per line.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { parseDesignSurfaces, isDarkHex } from './surface-lib.mjs';

const mode = process.argv[2] || 'all';
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const problems = [];
const json = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };

function surfaceIsDark(name, ds) {
  if (name === 'dark') return true;
  const s = ds.surfaces.get(name);
  return !!(s && s.bg && isDarkHex(s.bg));
}

function checkEdges(edges, seq, page, ds) {
  if (!edges || !seq.length) return;
  const openM = edges.match(/open\s+([a-z0-9-]+)/i);
  if (openM) {
    const want = openM[1].toLowerCase();
    const first = seq[0].s;
    const ok = want === 'dark' ? (first === 'dark' || first === 'image' || surfaceIsDark(first, ds)) : first === want;
    if (!ok) problems.push(`${page}: first section "${seq[0].id}" is ${first}; RHYTHM.md says the page opens ${want}`);
  }
  const closeM = edges.match(/close\s+([a-z0-9-]+)/i);
  if (closeM) {
    const want = closeM[1].toLowerCase();
    const last = seq[seq.length - 1].s;
    const ok = want === 'dark' ? (last === 'dark' || surfaceIsDark(last, ds)) : last === want;
    if (!ok) problems.push(`${page}: last section "${seq[seq.length - 1].id}" is ${last}; RHYTHM.md says the page closes ${want}`);
  }
}

function rhythm() {
  if (!existsSync('DESIGN.md')) { problems.push('DESIGN.md is missing (needed to verify defined surface tokens)'); return; }
  const ds = parseDesignSurfaces('DESIGN.md');
  if (ds.problems.length) { problems.push(...ds.problems); return; }
  const allowed = ds.names;

  if (!existsSync('RHYTHM.md')) return problems.push('RHYTHM.md is missing (table: | page | section_id | surface | note |)');
  const rhythmText = readFileSync('RHYTHM.md', 'utf8');
  const rows = {}; // page -> [{id, s}]
  for (const l of rhythmText.split('\n')) {
    const c = l.split('|').map(s => s.trim()); if (c.length < 4 || /^-+$/.test(c[1]) || /^page$/i.test(c[1])) continue;
    const [, page, id, surface] = c; if (!page || !id || !surface) continue;
    const s = surface.toLowerCase().replace(/^--s-/, '');
    if (!allowed.includes(s)) { problems.push(`RHYTHM.md ${page}/${id}: surface "${surface}" is not defined in DESIGN.md (defined: ${allowed.join(', ')})`); continue; }
    (rows[page] ||= []).push({ id, s });
  }
  const sec = json('SECTION-MAP.json'); if (!sec || !sec.routes) return problems.push('SECTION-MAP.json missing or has no routes');
  for (const [page, list] of Object.entries(sec.routes)) {
    const r = rows[page] || []; const byId = Object.fromEntries(r.map(x => [x.id, x.s]));
    for (const row of list) {
      if (row.surface) {
        const rs = String(row.surface).trim().toLowerCase().replace(/^--s-/, '');
        if (!allowed.includes(rs)) problems.push(`SECTION-MAP.json ${page}/${row.section_id}: surface "${row.surface}" is not defined in DESIGN.md (defined: ${allowed.join(', ')})`);
        else if (byId[row.section_id] && byId[row.section_id] !== rs) problems.push(`SECTION-MAP.json ${page}/${row.section_id}: surface "${rs}" disagrees with RHYTHM.md ("${byId[row.section_id]}")`);
      }
      if (!byId[row.section_id]) problems.push(`RHYTHM.md has no row for ${page}/${row.section_id}`);
    }
    const seq = list.map(x => ({ id: x.section_id, s: byId[x.section_id] })).filter(x => x.s);
    if (seq.length !== list.length) continue;
    const edges = (rhythmText.match(/Rhythm edges:\s*(.+)/i) || [])[1] || ''; // a project choice; free unless declared
    checkEdges(edges, seq, page, ds);
    for (let i = 0; i < seq.length; i++) {
      const a = seq[i], p = seq[i - 1], n = seq[i + 1];
      if (n && a.s === n.s && surfaceIsDark(a.s, ds) && a.s !== ds.defaultSurface) {
        problems.push(`${page}: "${a.id}" and "${n.id}" are both dark surface "${a.s}" and touch`);
      }
      if (n && a.s === 'band' && n.s === 'band') problems.push(`${page}: two bands touch at "${a.id}"`);
      if (a.s === 'band') {
        if (!p || !n) problems.push(`${page}: band "${a.id}" is at the page edge`);
        else if (p.s === 'band' || n.s === 'band' || p.s === 'image' || n.s === 'image') {
          problems.push(`${page}: band "${a.id}" must sit between contrasting surfaces (has ${p.s} before, ${n.s} after)`);
        }
      }
    }
  }
}

function walk(d, out = []) { if (!existsSync(d)) return out; for (const f of readdirSync(d)) { if (f === 'node_modules' || f.startsWith('.')) continue; const p = join(d, f); statSync(p).isDirectory() ? walk(p, out) : out.push(p); } return out; }
function tokens() {
  if (!existsSync('DESIGN.md')) problems.push('DESIGN.md is missing');
  else {
    const ds = parseDesignSurfaces('DESIGN.md');
    problems.push(...ds.problems);
  }
  const src = arg('--src', 'src'); const files = walk(src).filter(f => ['.css', '.scss', '.astro', '.tsx', '.jsx', '.vue', '.svelte', '.html'].includes(extname(f)));
  const hex = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g;
  for (const f of files) {
    const txt = readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
    // Allow token hex values inside :root / @theme blocks, never in section rules
    const stripped = txt.replace(/(?::root|@theme(?:\s+inline)?)\s*\{[^}]*\}/g, m => '\n'.repeat((m.match(/\n/g) || []).length));
    const lines = stripped.split('\n');
    lines.forEach((l, i) => {
      if (/^\s*(\/\/|\/\*|\*)/.test(l) || /href=["']#|url\(#|id=["']#/.test(l)) return;
      const m = l.match(hex);
      if (m && /(color|background|border|fill|stroke|shadow|gradient|outline|bg-\[|text-\[|from-\[|to-\[)/i.test(l)) {
        problems.push(`${f}:${i + 1} raw colour ${m[0]}; use a surface token (var(--s-*)) or a palette token`);
      }
    });
  }
}

function fluff() {
  const sec = json('SECTION-MAP.json'); if (!sec || !sec.routes) return problems.push('SECTION-MAP.json missing or has no routes');
  for (const [page, list] of Object.entries(sec.routes)) for (const r of list) if (Array.isArray(r.elements) && r.elements.length > 4 && !r.extra_reason) problems.push(`${page}/${r.section_id}: ${r.elements.length} elements (budget 4: headline, support line, proof, action). Cut or add "extra_reason".`);
}

if (mode === 'rhythm' || mode === 'all') rhythm();
if (mode === 'tokens' || mode === 'all') tokens();
if (mode === 'fluff' || mode === 'all') fluff();
if (problems.length) { console.log('COHESION FAIL\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('cohesion ok (' + mode + ')');
