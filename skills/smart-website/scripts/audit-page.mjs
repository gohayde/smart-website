#!/usr/bin/env node
// Phase 6/7/8 measurement harness. Why: scores need evidence; motion, mobile, fonts, contrast and slop
// signals cannot be judged by eye from one image.
// Usage:
//   node audit-page.mjs --urls http://localhost:3000/,http://localhost:3000/services/x --out private/audit-1
//        [--views desktop,tablet,phone] [--banned "Inter,..."] [--allow "Instrument Serif,DM Sans"]
//        [--cta "a.cta-primary"] [--shots] [--states] [--sections]
//   --states: screenshot hover, focus and open states (buttons, cards, accordions, form steps) into <out>/states/ (first url only)
//   --sections: screenshot every section at each view into <out>/sections/ for side-by-side scoring (first url only)    (--shots: only capture screenshots for the first url; other urls get Floor checks only)
// Needs playwright in the project (npm i -D playwright) or globally; Chrome is used if present.
// Exit code 1 if any Floor check FAILS. "manual" items never fail the run but must be looked at (see report.manual).
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const req = createRequire(join(process.cwd(), 'noop.js'));
let chromium;
try { ({ chromium } = req('playwright')); } catch { ({ chromium } = await import('playwright')); }

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
if (process.argv.includes('--help')) { console.log('node audit-page.mjs --urls a,b --out dir [--views desktop,tablet,phone] [--banned a,b] [--allow a,b] [--cta selector] [--shots] [--states] [--sections]'); process.exit(0); }
const urls = (arg('--urls', arg('--url', '')) || '').split(',').map(s => s.trim()).filter(Boolean);
if (!urls.length) { console.error('--urls required'); process.exit(2); }
const out = arg('--out', 'audit'); mkdirSync(out, { recursive: true });
const BANNED = arg('--banned', 'Inter,Geist,Poppins,Space Grotesk,Plus Jakarta Sans,Manrope,DM Sans,Outfit,Sora,Instrument Serif').split(',').map(s => s.trim().toLowerCase());
const ALLOW = arg('--allow', '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const CTA = arg('--cta', '');
const ALL = { desktop: { w: 1440, h: 900 }, tablet: { w: 820, h: 1180 }, phone: { w: 390, h: 844 } };
const views = arg('--views', 'desktop,tablet,phone').split(',').map(s => s.trim()).filter(v => ALL[v]);

let browser;
try { browser = await chromium.launch({ channel: 'chrome' }); } catch { browser = await chromium.launch(); }
const report = { when: new Date().toISOString(), pages: {}, floor: {}, manual: [], notes: [] };
const slug = u => (new URL(u).pathname.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home');

// Runs inside the page. Returns raw facts; verdicts are computed outside.
const inPage = ({ banned, allow, cta }) => {
  const res = { overflowX: document.documentElement.scrollWidth > window.innerWidth + 1, badFonts: [], contrast: [], needsVisualContrast: [], smallTap: [], brokenImgs: [], lowResImgs: [], stuckHidden: 0, h1: document.querySelectorAll('h1').length, ctaAboveFold: false, ctaInfo: null, emojiInUi: [], eyebrowRatio: 0, cliches: [], families: [], fontFaces: { loaded: 0, error: 0 } };
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true });
  const rgba = c => { g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (f, b) => [f[0] * f[3] + b[0] * (1 - f[3]), f[1] * f[3] + b[1] * (1 - f[3]), f[2] * f[3] + b[2] * (1 - f[3])];
  const L = ([r, G, b]) => { const f = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(G) + .0722 * f(b); };
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const norm = s => s.replace(/["']/g, '').replace(/__[A-Za-z0-9_]+$/, '').replace(/_[a-f0-9]{6,}$/i, '').replace(/ variable$/i, '').replace(/ fallback$/i, '').trim();
  const fams = new Set(); const seen = new Set(); const seenC = new Set();
  document.querySelectorAll('h1,h2,h3,h4,p,li,a,button,label,span,input,textarea,dt,dd,td,th,small,blockquote,figcaption').forEach(el => {
    if (!vis(el)) return; const cs = getComputedStyle(el);
    const first = norm(cs.fontFamily.split(',')[0]); if (first) fams.add(first);
    const l = first.toLowerCase(); const k = el.tagName + l;
    if (!seen.has(k)) { seen.add(k); if (banned.some(b => l === b || l.includes(b)) && !allow.includes(l)) res.badFonts.push({ tag: el.tagName, font: first }); if (['arial', 'times new roman', 'times', 'system-ui', '-apple-system', 'segoe ui', 'helvetica', 'sans-serif', 'serif'].includes(l)) res.badFonts.push({ tag: el.tagName, font: first, note: 'browser default' }); }
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (own) {
      const fg = rgba(cs.color); let bg = [255, 255, 255, 1], hasImg = false, p = el;
      while (p) { const s = getComputedStyle(p); if (s.backgroundImage && s.backgroundImage !== 'none') { hasImg = true; break; } const b = rgba(s.backgroundColor); if (b[3] > 0.95) { bg = b; break; } if (b[3] > 0) { bg = [...over(b, bg), 1]; } p = p.parentElement; }
      const t = el.textContent.trim().slice(0, 40);
      if (hasImg) { if (!seenC.has(t) && res.needsVisualContrast.length < 12) { seenC.add(t); res.needsVisualContrast.push(t); } }
      else { const fgc = over(fg, bg), a = L(fgc), b2 = L(bg), ratio = (Math.max(a, b2) + .05) / (Math.min(a, b2) + .05); const size = parseFloat(cs.fontSize), w = +cs.fontWeight; const need = (size >= 24 || (size >= 18.66 && w >= 700)) ? 3 : 4.5; const ck = fg + '|' + bg; if (ratio < need && !seenC.has(ck)) { seenC.add(ck); res.contrast.push({ text: t, ratio: +ratio.toFixed(2), need }); } }
    }
    if ((el.tagName === 'A' || el.tagName === 'BUTTON') && window.innerWidth < 500) {
      const r = el.getBoundingClientRect(); const isCtl = el.tagName === 'BUTTON' || el.getAttribute('role') === 'button' || el.closest('nav, header') || (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && !el.closest('p, li, footer'));
      if (isCtl && !el.closest('[aria-label*=breadcrumb i], .breadcrumb, .breadcrumbs') && (r.width < 44 || r.height < 44)) res.smallTap.push((el.textContent.trim().slice(0, 30)) || el.getAttribute('aria-label') || el.tagName);
    }
  });
  res.families = [...fams];
  if (document.fonts) { document.fonts.forEach(f => { if (f.status === 'loaded') res.fontFaces.loaded++; if (f.status === 'error') res.fontFaces.error++; }); }
  document.querySelectorAll('img').forEach(i => { const r = i.getBoundingClientRect(); if (!r.width) return; if (i.complete && i.naturalWidth === 0) res.brokenImgs.push(i.currentSrc.slice(-60)); else if (i.naturalWidth && i.naturalWidth < r.width * 0.9) res.lowResImgs.push(i.currentSrc.slice(-60)); });
  document.querySelectorAll('body *').forEach(el => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); if (cs.opacity === '0' && r.height > 40 && el.textContent.trim().length > 20 && cs.visibility !== 'hidden' && cs.display !== 'none') res.stuckHidden++; });
  const re = /tel:|wa\.me|whatsapp|book|call|quote|contact|appointment|schedule|get started|claim|free|visit|start|request|reserve|order|enquir|inquir|consult|check|see my|find out/i;
  const cands = cta ? [...document.querySelectorAll(cta)] : [...document.querySelectorAll('a,button')].filter(e => !e.closest('nav') && re.test((e.textContent + ' ' + (e.getAttribute('href') || ''))));
  for (const e of cands) { if (!vis(e)) continue; const r = e.getBoundingClientRect(); const href = e.getAttribute('href') || ''; const real = e.tagName === 'BUTTON' || (href && href !== '#' && !href.startsWith('javascript')); if (r.top >= 0 && r.bottom <= window.innerHeight && r.width >= 40 && r.height >= 32 && real) { res.ctaAboveFold = true; res.ctaInfo = { text: e.textContent.trim().slice(0, 30), href, w: Math.round(r.width), h: Math.round(r.height) }; break; } }
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  document.querySelectorAll('h1,h2,h3,button,nav a').forEach(e => { if (emoji.test(e.textContent)) res.emojiInUi.push(e.textContent.trim().slice(0, 30)); });
  const h2s = [...document.querySelectorAll('h2')]; let eyebrows = 0; h2s.forEach(h => { const p = h.previousElementSibling; if (p && /^(span|p|div)$/i.test(p.tagName) && p.textContent.trim().length > 0 && p.textContent.trim().length < 32 && (getComputedStyle(p).textTransform === 'uppercase' || /uppercase|tracking/.test(p.className || ''))) eyebrows++; }); res.eyebrowRatio = h2s.length ? +(eyebrows / h2s.length).toFixed(2) : 0;
  const txt = document.body.innerText.toLowerCase(); ['elevate your', 'next-gen', 'seamless', 'quality you can trust', 'experience the difference', 'unlock the power', 'cutting-edge', 'game-changer', 'world-class', 'tailored solutions', 'holistic approach', 'state-of-the-art', 'second to none'].forEach(c => { if (txt.includes(c)) res.cliches.push(c); });
  return res;
};

for (let ui = 0; ui < urls.length; ui++) {
  const url = urls[ui]; const name = slug(url); const shots = ui === 0 || !process.argv.includes('--shots'); const P = { views: {} };
  for (const vn of views) {
    const v = ALL[vn]; const ctx = await browser.newContext({ viewport: { width: v.w, height: v.h }, hasTouch: v.w < 500 });
    const page = await ctx.newPage(); const errs = []; page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 120)); }); page.on('pageerror', e => errs.push(String(e).slice(0, 120)));
    await page.goto(url, { waitUntil: 'load' });
    if (shots) await page.screenshot({ path: join(out, `${name}-${vn}-t0.png`) });
    await page.waitForTimeout(800); await page.evaluate(() => document.fonts && document.fonts.ready);
    if (shots) await page.screenshot({ path: join(out, `${name}-${vn}-fold.png`) });
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    for (const f of [0.25, 0.5, 0.75, 1]) { await page.evaluate(y => window.scrollTo(0, y), Math.max(0, (H - v.h) * f)); await page.waitForTimeout(500); if (shots) await page.screenshot({ path: join(out, `${name}-${vn}-scroll-${Math.round(f * 100)}.png`) }); }
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
    if (shots) await page.screenshot({ path: join(out, `${name}-${vn}-full.png`), fullPage: true });
    const data = await page.evaluate(inPage, { banned: BANNED, allow: ALLOW, cta: CTA });
    const focus = []; for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); focus.push(await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e); return { tag: e.tagName, visible: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none' }; })); }
    data.focusMissing = focus.filter(f => f && !f.visible).length;
    data.consoleErrors = errs.slice(0, 5);
    const rm = await ctx.newPage(); await rm.emulateMedia({ reducedMotion: 'reduce' }); await rm.goto(url, { waitUntil: 'load' }); await rm.waitForTimeout(300);
    await rm.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } });
    data.reducedMotionHidden = await rm.evaluate(() => [...document.querySelectorAll('h1,h2,h3,p,li')].filter(e => { let p = e; while (p) { if (getComputedStyle(p).opacity === '0') return true; p = p.parentElement; } return false; }).length);
    await rm.close();
    if (ui === 0 && (process.argv.includes('--states') || process.argv.includes('--sections'))) {
      const sp = await ctx.newPage(); await sp.goto(url, { waitUntil: 'load' }); await sp.waitForTimeout(600);
      if (process.argv.includes('--sections')) {
        mkdirSync(join(out, 'sections'), { recursive: true });
        const secs = await sp.$$('main > section, body > section, section[id], footer'); let k = 0;
        for (const el of secs) { try { await el.scrollIntoViewIfNeeded(); await sp.waitForTimeout(350); await el.screenshot({ path: join(out, 'sections', `${name}-${vn}-${String(++k).padStart(2, '0')}.png`) }); } catch {} }
      }
      if (process.argv.includes('--states')) {
        mkdirSync(join(out, 'states'), { recursive: true });
        const groups = { button: 'a[class*=btn],a[class*=button],button:not([aria-expanded])', card: '[class*=card]', accordion: 'main [aria-expanded],main summary,details > summary' };
        for (const [g, sel] of Object.entries(groups)) {
          const el = (await sp.$$(sel))[0]; if (!el) { report.notes.push(`no ${g} found for state screenshots at ${vn}`); continue; }
          try {
            await el.scrollIntoViewIfNeeded(); await sp.waitForTimeout(250);
            await el.screenshot({ path: join(out, 'states', `${name}-${vn}-${g}-default.png`) });
            if (vn === 'desktop') { await el.hover(); await sp.waitForTimeout(250); await el.screenshot({ path: join(out, 'states', `${name}-${vn}-${g}-hover.png`) }); }
            await el.focus(); await sp.keyboard.press('Tab'); await sp.keyboard.press('Shift+Tab'); await sp.waitForTimeout(150); await el.screenshot({ path: join(out, 'states', `${name}-${vn}-${g}-focus.png`) });
            if (g === 'accordion') { await el.click(); await sp.waitForTimeout(350); const box = await el.evaluateHandle(e => e.closest('details, [class*=faq], [class*=accordion], li, div') || e); await box.asElement().screenshot({ path: join(out, 'states', `${name}-${vn}-${g}-open.png`) }); }
          } catch (e) { report.notes.push(`state capture ${g} ${vn}: ${String(e).slice(0, 80)}`); }
        }
        const last = (await sp.$$('main [aria-expanded],main summary,details > summary')).pop();
        if (last) { try { await last.scrollIntoViewIfNeeded(); await last.click(); await sp.waitForTimeout(350); await last.screenshot({ path: join(out, 'states', `${name}-${vn}-accordion-last-open.png`) }); } catch {} }
      }
      await sp.close();
    }
    P.views[vn] = data; await ctx.close();
  }
  { const ctx = await browser.newContext({ viewport: { width: 320, height: 700 } }); const p = await ctx.newPage(); await p.goto(url); P.views.w320 = { overflowX: await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1) }; await ctx.close(); }
  report.pages[name] = P;
}
await browser.close();

const any = (f) => Object.values(report.pages).some(p => Object.values(p.views).some(f));
const home = Object.values(report.pages)[0];
const fails = {
  bannedOrDefaultFont: any(v => v.badFonts?.length),
  moreThanTwoFamilies: any(v => v.families && v.families.length > 3),
  fontFileFailed: any(v => v.fontFaces?.error > 0),
  contrastBelowAA: any(v => v.contrast?.length),
  horizontalOverflow: any(v => v.overflowX),
  contentStuckHidden: any(v => v.stuckHidden > 0),
  reducedMotionHidesContent: any(v => v.reducedMotionHidden > 0),
  noRealCtaAboveFold: !!(home.views.desktop && home.views.phone) && !(home.views.desktop.ctaAboveFold && home.views.phone.ctaAboveFold),
  smallTapTargets: any(v => v.smallTap?.length),
  brokenImages: any(v => v.brokenImgs?.length),
  consoleErrors: any(v => v.consoleErrors?.length),
  missingOrManyH1: any(v => v.h1 !== undefined && v.h1 !== 1),
  emojiInUi: any(v => v.emojiInUi?.length),
  sloppyCopyCliches: any(v => v.cliches?.length),
  eyebrowOnMostHeadings: any(v => v.eyebrowRatio > 0.6),
};
report.floor = Object.fromEntries(Object.entries(fails).map(([k, b]) => [k, b ? 'FAIL' : 'pass']));
if (any(v => v.needsVisualContrast?.length)) report.manual.push('Text over photos or gradients: check legibility in the screenshots (needsVisualContrast per view).');
if (any(v => v.lowResImgs?.length)) report.manual.push('Images lower resolution than their display size (lowResImgs): check crops at 2x.');
if (any(v => v.focusMissing > 0)) report.manual.push('Some focused elements showed no visible focus style (focusMissing): check keyboard focus on the form and menu.');
report.notes.push('Also run Lighthouse mobile once on Home and one service page: npx lighthouse <url> --form-factor=mobile --only-categories=performance,accessibility,seo --output=json (lab result).');
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ out, floor: report.floor, manual: report.manual }, null, 2));
process.exit(Object.values(report.floor).includes('FAIL') ? 1 : 0);
