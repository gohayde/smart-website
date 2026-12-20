#!/usr/bin/env node
// Phase 7 and 8 measurement harness. Why: scores need evidence, and motion/mobile/fonts/contrast
// cannot be judged by eye from one pixel diff. Usage:
//   node audit-page.mjs --url http://localhost:3000/ --out private/audit-1 [--banned "Inter,Geist,..."] [--allow "Instrument Serif,DM Sans"]
// Needs: npm i -D playwright (and a Chromium; Chrome is used if present). Prints a JSON summary and writes report.json.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
if (process.argv.includes('--help')) { console.log('node audit-page.mjs --url <url> --out <dir> [--banned a,b] [--allow a,b]'); process.exit(0); }
const url = arg('--url'); const out = arg('--out', 'audit'); if (!url) { console.error('--url required'); process.exit(2); }
const BANNED = (arg('--banned', 'Inter,Geist,Poppins,Space Grotesk,Plus Jakarta Sans,Manrope,DM Sans,Outfit,Sora,Instrument Serif')).split(',').map(s => s.trim().toLowerCase());
const ALLOW = (arg('--allow', '')).split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
mkdirSync(out, { recursive: true });

const VIEWS = [{ n: 'desktop', w: 1440, h: 900 }, { n: 'tablet', w: 820, h: 1180 }, { n: 'phone', w: 390, h: 844 }];
const report = { url, when: new Date().toISOString(), floor: {}, views: {}, notes: [] };
let browser;
try { browser = await chromium.launch({ channel: 'chrome' }); } catch { browser = await chromium.launch(); }

const lum = ([r, g, b]) => { const f = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };

for (const v of VIEWS) {
  const ctx = await browser.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: 1, hasTouch: v.w < 500 });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await page.screenshot({ path: join(out, `${v.n}-t0.png`) });           // flash / FOUC check
  await page.waitForTimeout(800);
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.screenshot({ path: join(out, `${v.n}-fold.png`) });          // above the fold, settled
  // Scroll through to trigger reveals, capture checkpoints
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (const f of [0.25, 0.5, 0.75, 1]) {
    await page.evaluate(y => window.scrollTo(0, y), Math.max(0, (H - v.h) * f));
    await page.waitForTimeout(600);
    await page.screenshot({ path: join(out, `${v.n}-scroll-${Math.round(f * 100)}.png`) });
  }
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  await page.screenshot({ path: join(out, `${v.n}-full.png`), fullPage: true });

  const data = await page.evaluate(({ banned, allow }) => {
    const res = { overflowX: document.documentElement.scrollWidth > window.innerWidth + 1, badFonts: [], lowContrast: [], smallTap: [], stuckHidden: 0, lowResImgs: [], ctaAboveFold: false, h1: document.querySelectorAll('h1').length };
    const seen = new Set();
    const parse = s => (s.match(/[\d.]+/g) || []).slice(0, 4).map(Number);
    const sel = 'h1,h2,h3,p,li,a,button,nav a,label,span,[data-stat]';
    document.querySelectorAll(sel).forEach(el => {
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return;
      const first = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      const key = el.tagName + first; if (!seen.has(key)) { seen.add(key); const l = first.toLowerCase(); if (banned.includes(l) && !allow.includes(l)) res.badFonts.push({ tag: el.tagName, font: first }); if (['arial', 'times new roman', 'system-ui', '-apple-system', 'segoe ui', 'times'].includes(l)) res.badFonts.push({ tag: el.tagName, font: first, note: 'browser default' }); }
      if (el.childNodes.length && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) {
        const fg = parse(cs.color), a = fg[3] ?? 1;
        let bgEl = el, bg = [255, 255, 255, 0];
        while (bgEl) { const b = parse(getComputedStyle(bgEl).backgroundColor); if ((b[3] ?? 1) > 0.5 || b.length === 3) { bg = b; break; } bgEl = bgEl.parentElement; }
        res.__pairs = res.__pairs || []; res.__pairs.push({ fg: fg.slice(0, 3), bg: bg.slice(0, 3), size: parseFloat(cs.fontSize), weight: +cs.fontWeight, t: el.textContent.trim().slice(0, 40), a });
      }
      if ((el.tagName === 'A' || el.tagName === 'BUTTON') && window.innerWidth < 500 && (r.width < 44 || r.height < 44)) res.smallTap.push(el.textContent.trim().slice(0, 30) || el.getAttribute('aria-label') || el.tagName);
    });
    document.querySelectorAll('img').forEach(i => { const r = i.getBoundingClientRect(); if (r.width && i.naturalWidth && i.naturalWidth < r.width * 0.9) res.lowResImgs.push(i.currentSrc.slice(-60)); });
    document.querySelectorAll('body *').forEach(el => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); if (cs.opacity === '0' && r.height > 40 && r.top < window.innerHeight * 3 && el.textContent.trim().length > 20 && cs.visibility !== 'hidden') res.stuckHidden++; });
    res.ctaAboveFold = [...document.querySelectorAll('a,button')].some(e => { const r = e.getBoundingClientRect(); const t = (e.textContent + ' ' + (e.getAttribute('href') || '')).toLowerCase(); return r.top >= 0 && r.top < window.innerHeight && /tel:|wa\.me|whatsapp|book|call|quote|contact|appointment/.test(t); });
    return res;
  }, { banned: BANNED, allow: ALLOW });
  const pairs = data.__pairs || []; delete data.__pairs;
  const seenP = new Set();
  for (const p of pairs) {
    const a = lum(p.fg), b = lum(p.bg), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    const large = p.size >= 24 || (p.size >= 18.66 && p.weight >= 700); const need = large ? 3 : 4.5;
    const k = p.fg + '|' + p.bg; if (ratio < need && !seenP.has(k)) { seenP.add(k); data.lowContrast.push({ text: p.t, ratio: +ratio.toFixed(2), need }); }
  }
  // Reduced motion: content must still be visible
  const rm = await ctx.newPage(); await rm.emulateMedia({ reducedMotion: 'reduce' }); await rm.goto(url, { waitUntil: 'load' }); await rm.waitForTimeout(300);
  data.reducedMotionHidden = await rm.evaluate(() => [...document.querySelectorAll('h1,h2,p')].filter(e => getComputedStyle(e).opacity === '0' && e.textContent.trim()).length);
  await rm.close();
  report.views[v.n] = data;
  await ctx.close();
}

// Overflow at the narrow extra widths
for (const w of [320]) { const ctx = await browser.newContext({ viewport: { width: w, height: 700 } }); const p = await ctx.newPage(); await p.goto(url); report.views[`w${w}`] = { overflowX: await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1) }; await ctx.close(); }
await browser.close();

const V = report.views;
report.floor = {
  bannedOrDefaultFont: Object.values(V).some(x => x.badFonts?.length),
  contrastBelowAA: Object.values(V).some(x => x.lowContrast?.length),
  horizontalOverflow: Object.values(V).some(x => x.overflowX),
  contentStuckHidden: Object.values(V).some(x => x.stuckHidden > 0),
  reducedMotionIgnored: Object.values(V).some(x => x.reducedMotionHidden > 0),
  noCtaAboveFold: !(V.desktop.ctaAboveFold && V.phone.ctaAboveFold),
  smallTapTargets: (V.phone.smallTap || []).length > 0,
  missingOrManyH1: V.desktop.h1 !== 1,
};
report.notes.push('Run Lighthouse separately: npx lighthouse <url> --form-factor=mobile --only-categories=performance,accessibility,seo --output=json (lab result; also run on one service page).');
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ out, floor: report.floor }, null, 2));
process.exit(Object.values(report.floor).some(Boolean) ? 1 : 0);
