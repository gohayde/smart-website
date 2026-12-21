#!/usr/bin/env node
// Compares every button on the page with one approved shape, and enforces an accent-only rule.
//   node check-buttons.mjs --url http://localhost:4321/ [--selector "a.btn,button.btn"] [--fills "#0b3d5c,#ffffff"] [--accent "#ff6b57" --only ".btn-book"]
// Fails when: button heights, radius or padding differ between buttons; a button fill is not in the approved list; the accent colour appears
// (text, background, border) on any element outside the --only selector.
import { createRequire } from 'node:module';
import { join } from 'node:path';
const req = createRequire(join(process.cwd(), 'noop.js'));
let chromium; try { ({ chromium } = req('playwright')); } catch { ({ chromium } = await import('playwright')); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const url = arg('--url'); if (!url) { console.error('--url required'); process.exit(2); }
const sel = arg('--selector', 'a[class*=btn],a[class*=button],button:not([aria-expanded]):not([class*=nav])'); const fills = (arg('--fills', '') || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const accent = arg('--accent'), only = arg('--only');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: Number(arg('--width', 1440)), height: 900 } }); await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(600);
const r = await p.evaluate(({ sel, accent, only }) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true });
  const hex = c => { g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return d[3] ? '#' + [d[0], d[1], d[2]].map(x => x.toString(16).padStart(2, '0')).join('') : 'transparent'; };
  const btns = [...document.querySelectorAll(sel)].filter(e => e.getBoundingClientRect().width > 0).map(e => { const cs = getComputedStyle(e); return { t: e.textContent.trim().slice(0, 24), h: Math.round(e.getBoundingClientRect().height), rad: cs.borderRadius, pad: cs.padding, fill: hex(cs.backgroundColor), tt: cs.textTransform, fs: cs.fontSize, shadow: cs.outlineStyle === 'none' ? '' : '' }; });
  const out = []; if (accent) { const a = hex(accent); document.querySelectorAll('body *').forEach(e => { if (only && e.closest(only)) return; const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); if (!r.width) return; const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if ((own && hex(cs.color) === a) || hex(cs.backgroundColor) === a || (cs.borderStyle !== 'none' && hex(cs.borderTopColor) === a && parseFloat(cs.borderTopWidth) > 0)) out.push((e.tagName + '.' + (e.className || '')).slice(0, 50) + ' "' + e.textContent.trim().slice(0, 20) + '"'); }); }
  return { btns, out: out.slice(0, 10) };
}, { sel, accent, only });
await b.close();
const problems = []; const bt = r.btns; const uniq = k => [...new Set(bt.map(x => x[k]))];
if (uniq('h').length > 2) problems.push(`button heights differ: ${uniq('h').join(', ')}px (allow one size, plus one compact size)`);
if (uniq('rad').length > 1) problems.push(`button radii differ: ${uniq('rad').join(' | ')}`);
if (uniq('tt').length > 1) problems.push(`button label case differs: ${uniq('tt').join(' | ')}`);
if (uniq('pad').length > 2) problems.push(`button padding differs: ${uniq('pad').join(' | ')}`);
if (fills.length) for (const x of bt) if (x.fill !== 'transparent' && !fills.includes(x.fill)) problems.push(`button "${x.t}" fill ${x.fill} is not in the approved list`);
if (r.out.length) problems.push(`accent ${accent} used outside ${only}: ${r.out.join('; ')}`);
if (!bt.length) problems.push('no buttons found with the selector');
if (problems.length) { console.log('CHECK-BUTTONS FAIL\n- ' + problems.join('\n- ')); process.exit(1); }
console.log(`check-buttons ok (${bt.length} buttons)`);
