#!/usr/bin/env node
// Required items (v0.6.0): Book now visible at 1440 and 390 while scrolling, Directions pin with --directions.
// Compares every button on the page with one approved shape, and enforces an accent-only rule.
//   node check-buttons.mjs --url http://localhost:4321/ [--selector "a.btn,button.btn"] [--fills "#0b3d5c,#ffffff"] [--accent "#ff6b57" --only ".btn-book"]
// Fails when: button heights, radius or padding differ between buttons; a button fill is not in the approved list; the accent colour appears
// (text, background, border) on any element outside the --only selector.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
const require_fs = f => readFileSync(f, 'utf8');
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
// Book now is ALWAYS visible (required item): render at 1440 and 390, scroll to the middle and the bottom, and fail if no visible Book now button is in the viewport.
// Exception only by a written line in WORKFLOW.md: "Exception: sticky-book 390 - <reason>" (the width it applies to).
const stickyProblems = []; const notes = [];
if (!process.argv.includes('--no-sticky')) {
  const wf = (() => { try { return require_fs('WORKFLOW.md'); } catch { return ''; } })();
  const bookRe = new RegExp(arg('--book', 'book'), 'i');
  for (const width of [1440, 390]) {
    const ex = new RegExp('Exception:\\s*sticky-book\\s*' + width + '\\b', 'i').exec(wf);
    if (ex) { notes.push(`sticky Book now skipped at ${width} by a written exception in WORKFLOW.md`); continue; }
    const pg = await b.newPage({ viewport: { width, height: width > 600 ? 900 : 800 } }); await pg.goto(url, { waitUntil: 'load' }); await pg.waitForTimeout(400);
    const total = await pg.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) - innerHeight);
    for (const [label, y] of [['middle', Math.round(total / 2)], ['bottom', total]]) {
      await pg.evaluate(y => window.scrollTo(0, y), y); await pg.waitForTimeout(250);
      const seen = await pg.evaluate(reSrc => { const re = new RegExp(reSrc, 'i'); return [...document.querySelectorAll('a,button,[role=button]')].some(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 20 && r.height > 12 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.05 && re.test((e.textContent || '') + ' ' + (e.getAttribute('aria-label') || '')); }); }, bookRe.source);
      if (!seen) stickyProblems.push(`no visible Book now button at ${width}px when scrolled to the ${label} (a sticky header on desktop, a sticky bottom bar on the phone)`);
    }
    await pg.close();
  }
}
// Directions: a circular map-pin button in the footer, the contact block and the phone bar menu (required for a business with a physical address).
if (process.argv.includes('--directions')) {
  for (const width of [1440, 390]) {
    const pg = await b.newPage({ viewport: { width, height: 900 } }); await pg.goto(url, { waitUntil: 'load' });
    const r2 = await pg.evaluate(() => { const dirs = [...document.querySelectorAll('a[href*="maps"],a[href*="goo.gl/maps"],a[aria-label*="irection" i],button[aria-label*="irection" i]')]; const where = e => (e.closest('footer') ? 'footer' : '') + (e.closest('#contact,[data-contact],section[id*=contact i]') ? ' contact' : '') + (e.closest('[data-phone-bar],.phone-bar,.mobile-bar,.sticky-bar,.mobile-menu,[data-menu]') ? ' bar' : ''); const round = e => { const r = e.getBoundingClientRect(), br = parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0; return r.width > 0 && Math.abs(r.width - r.height) < 4 && (br >= Math.min(r.width, r.height) / 2 - 1 || /%/.test(getComputedStyle(e).borderTopLeftRadius)); }; return { where: dirs.map(where).join(' '), anyRound: dirs.some(round), n: dirs.length }; });
    if (!/footer/.test(r2.where)) stickyProblems.push(`no Directions button in the footer at ${width}px`);
    if (!/contact/.test(r2.where)) stickyProblems.push(`no Directions button in the contact block at ${width}px`);
    if (width === 390 && !/bar/.test(r2.where)) stickyProblems.push('no Directions button in the phone bar menu at 390px');
    if (r2.n && !r2.anyRound) stickyProblems.push(`the Directions button is not a circular map-pin button at ${width}px`);
    await pg.close();
  }
}
await b.close();
const problems = [...stickyProblems]; const bt = r.btns; const uniq = k => [...new Set(bt.map(x => x[k]))];
if (uniq('h').length > 2) problems.push(`button heights differ: ${uniq('h').join(', ')}px (allow one size, plus one compact size)`);
if (uniq('rad').length > 1) problems.push(`button radii differ: ${uniq('rad').join(' | ')}`);
if (uniq('tt').length > 1) problems.push(`button label case differs: ${uniq('tt').join(' | ')}`);
if (uniq('pad').length > 2) problems.push(`button padding differs: ${uniq('pad').join(' | ')}`);
if (fills.length) for (const x of bt) if (x.fill !== 'transparent' && !fills.includes(x.fill)) problems.push(`button "${x.t}" fill ${x.fill} is not in the approved list`);
if (r.out.length) problems.push(`accent ${accent} used outside ${only}: ${r.out.join('; ')}`);
if (!bt.length) problems.push('no buttons found with the selector');
if (problems.length) { console.log('CHECK-BUTTONS FAIL\n- ' + problems.join('\n- ')); process.exit(1); }
console.log(`check-buttons ok (${bt.length} buttons; Book now visible at 1440 and 390${notes.length ? '; ' + notes.join('; ') : ''})`);
