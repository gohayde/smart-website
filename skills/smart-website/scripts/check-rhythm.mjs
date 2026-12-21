#!/usr/bin/env node
// Renders the built page and samples every section's real background, then compares it with RHYTHM.md and the surface tokens.
//   node check-rhythm.mjs --url http://localhost:4321/ --page home [--width 1440]
// Fails on: a section whose sampled surface differs from RHYTHM.md; two dark sections touching; a band not between light/tint and light/dark;
// the page not opening dark/image or not closing dark; light text on a light surface (white text on anything lighter than mid-tone).
// Surfaces are matched to the --s-dark/--s-light/--s-tint/--s-band/--s-image values of :root; a section with a background image is "image".
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const req = createRequire(join(process.cwd(), 'noop.js'));
let chromium; try { ({ chromium } = req('playwright')); } catch { ({ chromium } = await import('playwright')); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const url = arg('--url'), page = arg('--page', 'home'), width = Number(arg('--width', 1440));
if (!url) { console.error('--url required'); process.exit(2); }
if (!existsSync('RHYTHM.md')) { console.log('CHECK-RHYTHM FAIL\n- RHYTHM.md missing'); process.exit(1); }
const want = []; for (const l of readFileSync('RHYTHM.md', 'utf8').split('\n')) { const c = l.split('|').map(s => s.trim()); if (c.length >= 4 && c[1] === page && c[2] && c[3] && !/^-+$/.test(c[2])) want.push({ id: c[2], s: c[3].toLowerCase() }); }
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width, height: 900 } }); await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(700);
const got = await p.evaluate(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true });
  const rgba = c => { g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, G, b]) => { const f = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(G) + .0722 * f(b); };
  const root = getComputedStyle(document.documentElement); const surf = {}; for (const k of ['dark', 'light', 'tint', 'band', 'image']) { const v = root.getPropertyValue('--s-' + k).trim(); surf[k] = v ? rgba(v).slice(0, 3).join(',') : null; }
  const secs = [...document.querySelectorAll('main > section, body > section, section[id], footer')].filter((e, i, a) => a.indexOf(e) === i);
  return { surf, secs: secs.map(e => { let bg = null, img = false, p = e; while (p) { const cs = getComputedStyle(p); if (cs.backgroundImage !== 'none') { img = true; break; } const c = rgba(cs.backgroundColor); if (c[3] > .95) { bg = c; break; } p = p.parentElement; } const h = e.querySelector('h1,h2,h3,p'); const tc = h ? rgba(getComputedStyle(h).color) : null; return { id: e.id || e.tagName.toLowerCase(), rgb: bg ? bg.slice(0, 3).join(',') : null, img, bgLum: bg ? lum(bg) : null, txtLum: tc ? lum(tc) : null }; }) };
});
await b.close();
const problems = []; const name = new Map(Object.entries(got.surf).filter(([, v]) => v).map(([k, v]) => [v, k]));
const seq = got.secs.map(s => ({ id: s.id, s: s.img ? 'image' : name.get(s.rgb) || null, raw: s.rgb, ...s }));
seq.forEach(s => { if (!s.s) problems.push(`section "${s.id}" background rgb(${s.raw}) matches no surface token (--s-*)`); });
for (const w of want) { const m = seq.find(s => s.id === w.id); if (!m) problems.push(`RHYTHM.md section "${w.id}" not found on the page`); else if (m.s && m.s !== w.s) problems.push(`section "${w.id}": page shows ${m.s}, RHYTHM.md says ${w.s}`); }
for (const s of seq) if (s.bgLum !== null && s.txtLum !== null) { const ratio = (Math.max(s.bgLum, s.txtLum) + .05) / (Math.min(s.bgLum, s.txtLum) + .05); if (ratio < 3) problems.push(`section "${s.id}": text contrast ${ratio.toFixed(1)}:1 against its surface (minimum 3:1 for headings, use the dark or light ink token)`); }
const k = seq.filter(s => s.s);
// Opening and closing surface are a PROJECT choice, not a global rule (v0.5.0). Declare `Rhythm edges: open dark|image, close dark` in RHYTHM.md to enforce them.
const edges = (readFileSync('RHYTHM.md', 'utf8').match(/Rhythm edges:\s*(.+)/i) || [])[1] || '';
if (k.length && /open\s+dark/i.test(edges) && !['dark', 'image'].includes(k[0].s)) problems.push(`page opens ${k[0].s}; RHYTHM.md says it must open dark or image`);
if (k.length && /close\s+dark/i.test(edges) && k[k.length - 1].s !== 'dark') problems.push(`page closes ${k[k.length - 1].s}; RHYTHM.md says it must close dark`);
for (let i = 0; i < k.length - 1; i++) { if (k[i].s === 'dark' && k[i + 1].s === 'dark') problems.push(`"${k[i].id}" and "${k[i + 1].id}" are both dark and touch`); if (k[i].s === 'band' && (!k[i - 1] || !['light', 'tint', 'dark'].includes(k[i - 1].s) || !['light', 'tint', 'dark'].includes(k[i + 1].s))) problems.push(`band "${k[i].id}" is not between light/tint and light/dark`); }
if (problems.length) { console.log('CHECK-RHYTHM FAIL\n- ' + problems.join('\n- ')); process.exit(1); }
console.log(`check-rhythm ok (${seq.length} sections)`);
