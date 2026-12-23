#!/usr/bin/env node
// Renders the built page and samples every section's real background, then compares it with RHYTHM.md and the defined surface tokens.
//   node check-rhythm.mjs --url http://localhost:4321/ --page home [--width 1440]
// Works with ANY --s-<name> surfaces defined in DESIGN.md (at least 3 surfaces + default-surface) as well as the legacy five names.
// Fails on: undefined surface in RHYTHM.md; a section whose sampled surface differs from RHYTHM.md; two identical dark non-default
// surfaces touching; a legacy band not between contrasting sections; declared Rhythm edges violated; text contrast under 3:1.
import { createRequire } from 'node:module';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseDesignSurfaces, LEGACY_FIVE, isDarkHex } from './surface-lib.mjs';

const req = createRequire(join(process.cwd(), 'noop.js'));
let chromium; try { ({ chromium } = req('playwright')); } catch { ({ chromium } = await import('playwright')); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const url = arg('--url'), page = arg('--page', 'home'), width = Number(arg('--width', 1440));
if (!url) { console.error('--url required'); process.exit(2); }
if (!existsSync('RHYTHM.md')) { console.log('CHECK-RHYTHM FAIL\n- RHYTHM.md missing'); process.exit(1); }

const ds = existsSync('DESIGN.md') ? parseDesignSurfaces('DESIGN.md') : { mode: 'legacy-five', names: LEGACY_FIVE, surfaces: new Map(), defaultSurface: 'light', problems: [] };
const definedNames = ds.names.length ? ds.names : LEGACY_FIVE;
const rhythmText = readFileSync('RHYTHM.md', 'utf8');
const want = [];
const problems = [];
if (existsSync('DESIGN.md') && ds.problems.length) problems.push(...ds.problems);

for (const l of rhythmText.split('\n')) {
  const c = l.split('|').map(s => s.trim());
  if (c.length >= 4 && c[1] === page && c[2] && c[3] && !/^-+$/.test(c[2])) {
    const s = c[3].toLowerCase().replace(/^--s-/, '');
    if (!definedNames.includes(s)) problems.push(`RHYTHM.md section "${c[2]}": surface "${c[3]}" is not defined in DESIGN.md (defined: ${definedNames.join(', ')})`);
    want.push({ id: c[2], s });
  }
}

const CH = process.env.SW_CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(f => { try { return statSync(f).isFile(); } catch { return false; } });
let b; try { b = await chromium.launch(); } catch (e) { if (!CH) throw e; b = await chromium.launch({ executablePath: CH }); }
const p = await b.newPage({ viewport: { width, height: 900 } });
await p.goto(url, { waitUntil: 'load' });
await p.waitForTimeout(700);
const got = await p.evaluate(({ knownNames }) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true });
  const rgba = c => { g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, G, b]) => { const f = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(G) + .7152 * 0 + .0722 * f(b); };
  const root = getComputedStyle(document.documentElement);
  const discovered = new Set(knownNames);
  try {
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules; } catch { continue; }
      for (const rule of rules || []) {
        if (!rule.style) continue;
        for (let i = 0; i < rule.style.length; i++) {
          const prop = rule.style[i];
          const m = prop.match(/^--s-([a-z][a-z0-9-]*)$/);
          if (m && !/(text|muted|border|accent)$/.test(m[1])) discovered.add(m[1]);
        }
      }
    }
  } catch {}
  const surf = {};
  for (const k of discovered) {
    const v = root.getPropertyValue('--s-' + k).trim() || root.getPropertyValue('--color-' + k).trim() || root.getPropertyValue('--' + k).trim();
    if (v) { const c = rgba(v); surf[k] = { rgb: c.slice(0, 3).join(','), lum: lum(c) }; }
  }
  const secs = [...document.querySelectorAll('main > section, body > section, section[id], footer')].filter((e, i, a) => a.indexOf(e) === i);
  return {
    surf,
    secs: secs.map(e => {
      let bg = null, img = false, el = e;
      while (el) {
        const cs = getComputedStyle(el);
        if (cs.backgroundImage !== 'none') { img = true; break; }
        const c = rgba(cs.backgroundColor);
        if (c[3] > .95) { bg = c; break; }
        el = el.parentElement;
      }
      const h = e.querySelector('h1,h2,h3,p');
      const tc = h ? rgba(getComputedStyle(h).color) : null;
      return { id: e.id || e.tagName.toLowerCase(), rgb: bg ? bg.slice(0, 3).join(',') : null, img, bgLum: bg ? lum(bg) : null, txtLum: tc ? lum(tc) : null };
    }),
  };
}, { knownNames: definedNames });
await b.close();

// Map rgb -> surface name(s) (prefer names defined in DESIGN.md)
const rgbToNames = new Map();
for (const [k, info] of Object.entries(got.surf)) {
  if (!info || !info.rgb) continue;
  (rgbToNames.get(info.rgb) || rgbToNames.set(info.rgb, []).get(info.rgb)).push(k);
}
const wantById = Object.fromEntries(want.map(w => [w.id, w.s]));
const pickName = (s) => {
  if (s.img && definedNames.includes('image')) return 'image';
  const cands = rgbToNames.get(s.rgb) || [];
  if (!cands.length) return null;
  if (wantById[s.id] && cands.includes(wantById[s.id])) return wantById[s.id];
  return cands.find(c => definedNames.includes(c)) || cands[0];
};
const seq = got.secs.map(s => ({ id: s.id, s: pickName(s), raw: s.rgb, ...s }));
seq.forEach(s => { if (!s.s) problems.push(`section "${s.id}" background rgb(${s.raw}) matches no defined surface token (--s-*)`); });
for (const w of want) {
  const m = seq.find(s => s.id === w.id);
  if (!m) problems.push(`RHYTHM.md section "${w.id}" not found on the page`);
  else if (m.s && m.s !== w.s) problems.push(`section "${w.id}": page shows ${m.s}, RHYTHM.md says ${w.s}`);
}
for (const s of seq) {
  if (s.bgLum !== null && s.txtLum !== null) {
    const ratio = (Math.max(s.bgLum, s.txtLum) + .05) / (Math.min(s.bgLum, s.txtLum) + .05);
    if (ratio < 3) problems.push(`section "${s.id}": text contrast ${ratio.toFixed(1)}:1 against its surface (minimum 3:1 for headings, use the surface's --s-*-text token)`);
  }
}

const isDarkSurf = (n) => {
  if (n === 'dark') return true;
  if (got.surf[n] && got.surf[n].lum < 0.14) return true;
  const dsS = ds.surfaces.get(n);
  return !!(dsS && dsS.bg && isDarkHex(dsS.bg));
};

const k = seq.filter(s => s.s);
// Opening and closing surface are a PROJECT choice, not a global rule. Declare `Rhythm edges: open <name>, close <name>` in RHYTHM.md to enforce them.
const edges = (rhythmText.match(/Rhythm edges:\s*(.+)/i) || [])[1] || '';
if (k.length && edges) {
  const om = edges.match(/open\s+([a-z0-9-]+)/i);
  if (om) {
    const w = om[1].toLowerCase();
    const ok = w === 'dark' ? (k[0].s === 'dark' || k[0].s === 'image' || isDarkSurf(k[0].s)) : k[0].s === w;
    if (!ok) problems.push(`page opens ${k[0].s}; RHYTHM.md says it must open ${w}`);
  }
  const cm = edges.match(/close\s+([a-z0-9-]+)/i);
  if (cm) {
    const w = cm[1].toLowerCase();
    const last = k[k.length - 1].s;
    const ok = w === 'dark' ? (last === 'dark' || isDarkSurf(last)) : last === w;
    if (!ok) problems.push(`page closes ${last}; RHYTHM.md says it must close ${w}`);
  }
}
for (let i = 0; i < k.length; i++) {
  const a = k[i], prev = k[i - 1], next = k[i + 1];
  if (next && a.s === next.s && isDarkSurf(a.s) && a.s !== ds.defaultSurface) {
    problems.push(`"${a.id}" and "${next.id}" are both dark surface "${a.s}" and touch`);
  }
  if (a.s === 'band') {
    if (!prev || !next || prev.s === 'band' || next.s === 'band' || prev.s === 'image' || next.s === 'image') {
      problems.push(`band "${a.id}" is not between contrasting surfaces`);
    }
  }
}
if (problems.length) { console.log('CHECK-RHYTHM FAIL\n- ' + problems.join('\n- ')); process.exit(1); }
console.log(`check-rhythm ok (${seq.length} sections, surfaces: ${definedNames.join(', ')})`);
