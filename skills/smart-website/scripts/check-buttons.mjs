#!/usr/bin/env node
// Required items: the CTA (label from the project) on screen at 1440 and 390 at every scroll stop, Directions pin with --directions.
// Compares every button on the page with one approved shape, and enforces an accent-only rule.
//   node check-buttons.mjs --url http://localhost:4321/ [--selector "a.btn,button.btn"] [--fills "#0b3d5c,#ffffff"] [--accent "#ff6b57" --only ".btn-book"]
// Fails when: button heights, radius or padding differ between buttons; a button fill is not in the approved list; the accent colour appears
// (text, background, border) on any element outside the --only selector.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { readFileSync, statSync } from 'node:fs';
const require_fs = f => readFileSync(f, 'utf8');
const req = createRequire(join(process.cwd(), 'noop.js'));
let chromium; try { ({ chromium } = req('playwright')); } catch { ({ chromium } = await import('playwright')); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const url = arg('--url'); if (!url) { console.error('--url required'); process.exit(2); }
const sel = arg('--selector', 'a[class*=btn],a[class*=button],button:not([aria-expanded]):not([class*=nav])'); const fills = (arg('--fills', '') || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const accent = arg('--accent'), only = arg('--only');
const CH = process.env.SW_CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(f => { try { return statSync(f).isFile(); } catch { return false; } });
let b; try { b = await chromium.launch(); } catch (e) { if (!CH) throw e; b = await chromium.launch({ executablePath: CH }); }
// Playwright's own Chromium, else the PC's Chrome or Edge.
const p = await b.newPage({ viewport: { width: Number(arg('--width', 1440)), height: 900 } }); await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(600);
const r = await p.evaluate(({ sel, accent, only }) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true });
  const hex = c => { g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return d[3] ? '#' + [d[0], d[1], d[2]].map(x => x.toString(16).padStart(2, '0')).join('') : 'transparent'; };
  const btns = [...document.querySelectorAll(sel)].filter(e => e.getBoundingClientRect().width > 0).map(e => { const cs = getComputedStyle(e); return { t: e.textContent.trim().slice(0, 24), h: Math.round(e.getBoundingClientRect().height), rad: cs.borderRadius, pad: cs.padding, fill: hex(cs.backgroundColor), tt: cs.textTransform, fs: cs.fontSize, shadow: cs.outlineStyle === 'none' ? '' : '' }; });
  const out = []; if (accent) { const a = hex(accent); document.querySelectorAll('body *').forEach(e => { if (only && e.closest(only)) return; const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); if (!r.width) return; const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if ((own && hex(cs.color) === a) || hex(cs.backgroundColor) === a || (cs.borderStyle !== 'none' && hex(cs.borderTopColor) === a && parseFloat(cs.borderTopWidth) > 0)) out.push((e.tagName + '.' + (e.className || '')).slice(0, 50) + ' "' + e.textContent.trim().slice(0, 20) + '"'); }); }
  return { btns, out: out.slice(0, 10) };
}, { sel, accent, only });
// The site's main CTA is ALWAYS on screen (required item): render at 1440 and 390 and scroll to the top, a quarter, the middle, three quarters and the bottom.
// At every stop one visible, uncovered button or link carrying the CTA label must be inside the viewport (a sticky header on desktop, a floating button or bar on the phone).
// The label is NOT built in. It is the marketing action the client chose ("Book now", "Get a quote"): --cta "<label>", else the `Sticky CTA: <label>` line in
// private/REQUIRED-SECTIONS.md, else a `CTA: <label>` line in WORKFLOW.md. With no label recorded this check fails.
// There is NO waiver and no off switch: Hadi's rule is that the CTA is on screen at all times. (The old `Exception: sticky-book` line in WORKFLOW.md is ignored and reported.)
const stickyProblems = []; const notes = [];
export const readCta = (cliLabel) => {
  if (cliLabel) return cliLabel.trim();
  for (const [f, re] of [['private/REQUIRED-SECTIONS.md', /sticky\s*cta\s*:\s*(.+)/i], ['WORKFLOW.md', /^\s*CTA\s*:\s*(.+)$/im]]) { try { const m = require_fs(f).match(re); if (m && m[1].trim() && !/^(n\/a|tbd|todo)/i.test(m[1].trim())) return m[1].trim().replace(/^["'`]|["'`]$/g, ''); } catch {} }
  return '';
};
const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const cta = readCta(arg('--cta'));
{
  const wf = (() => { try { return require_fs('WORKFLOW.md'); } catch { return ''; } })(); if (/Exception:\s*sticky-(cta|book)/i.test(wf)) notes.push('the sticky-CTA exception in WORKFLOW.md is no longer honoured: the CTA must float at all times');
  if (!cta) stickyProblems.push('no CTA label is recorded: write `Sticky CTA: <label>` in private/REQUIRED-SECTIONS.md (or `CTA: <label>` in WORKFLOW.md), or pass --cta "<label>"');
  else for (const width of [1440, 390]) {
    const pg = await b.newPage({ viewport: { width, height: width > 600 ? 900 : 800 } }); await pg.goto(url, { waitUntil: 'load' }); await pg.waitForTimeout(500);
    const total = await pg.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) - innerHeight);
    for (const [label, f] of [['top', 0], ['quarter', .25], ['middle', .5], ['three quarters', .75], ['bottom', 1]]) {
      await pg.evaluate(y => window.scrollTo(0, y), Math.round(total * f)); await pg.waitForTimeout(250);
      const seen = await pg.evaluate(reSrc => { const re = new RegExp(reSrc, 'i'); return [...document.querySelectorAll('a,button,[role=button]')].some(e => {
        const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (!(r.width > 20 && r.height > (innerWidth < 600 ? 31 : 12) && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.05 && cs.pointerEvents !== 'none')) return false;
        if (e.closest('[aria-hidden="true"],[inert],dialog:not([open])')) return false;
        { let pinned = false; for (let a = e; a && a !== document.documentElement; a = a.parentElement) { const ps = getComputedStyle(a).position; if (ps === 'fixed' || ps === 'sticky') { pinned = true; break; } } if (!pinned) return false; }
        if (!re.test(((e.textContent || '') + ' ' + (e.getAttribute('aria-label') || '')).replace(/\s+/g, ' ').trim())) return false;
        const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)); const top = document.elementFromPoint(x, y); return !!top && (top === e || e.contains(top) || top.contains(e)); }); }, esc(cta));
      if (!seen) stickyProblems.push(`the CTA "${cta}" is not visible and clickable at ${width}px when scrolled to the ${label} (it must float on screen at all times: a sticky header on desktop, a floating button or bar on the phone; check nothing covers it)`);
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
console.log(`check-buttons ok (${bt.length} buttons; CTA "${cta}" visible at 1440 and 390 at every scroll stop${notes.length ? '; ' + notes.join('; ') : ''})`);
