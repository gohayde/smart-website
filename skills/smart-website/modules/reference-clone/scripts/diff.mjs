#!/usr/bin/env node
// Screenshot a build at the reference's width and compare it to the reference image.
// Outputs: build.png, diff.png (red = mismatch), compare.png (reference | build | diff),
// a match score, and the worst horizontal strips so you know where to fix first.
// Usage: node diff.mjs <reference.png> <url-or-html-file> [--out clone/round-1] [--width 1440] [--tolerance 40]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { try { ({ chromium } = require(require.resolve('playwright', { paths: [process.cwd()] }))); } catch { console.error('Playwright is missing. In the project folder run: npm i -D playwright && npx playwright install chromium'); process.exit(1); } }

const args = process.argv.slice(2);
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const [refFile, target] = pos;
if (!refFile || !target) { console.error('Usage: node diff.mjs <reference.png> <url-or-html-file> [--out dir] [--width px] [--tolerance 40]'); process.exit(1); }
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const outDir = resolve(opt('--out', 'clone/round-1'));
const tol = Number(opt('--tolerance', 40));
mkdirSync(outDir, { recursive: true });
const mime = (f) => ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }[extname(f).toLowerCase()] || 'image/png');
const refUrl = `data:${mime(refFile)};base64,${readFileSync(refFile).toString('base64')}`;
const url = /^https?:\/\//.test(target) ? target : pathToFileURL(resolve(target)).href;
if (!/^https?:/.test(url) && !existsSync(resolve(target))) { console.error('Build not found: ' + target); process.exit(1); }

const browser = await chromium.launch();
const probe = await browser.newPage();
const ref = await probe.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); return { w: i.naturalWidth, h: i.naturalHeight }; }, refUrl);
const width = Number(opt('--width', ref.w));
// The reference may be a scaled screenshot: render at --width, then scale the build to the reference's pixel width.
const page = await browser.newPage({ viewport: { width, height: Math.round(ref.h * width / ref.w) } });
await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts && document.fonts.ready);
await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
await page.waitForTimeout(300);
const buildPng = await page.screenshot({ fullPage: true });
writeFileSync(join(outDir, 'build.png'), buildPng);
const buildUrl = `data:image/png;base64,${buildPng.toString('base64')}`;

const res = await probe.evaluate(async ({ refUrl, buildUrl, tol }) => {
  const load = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; };
  const [a, b] = await Promise.all([load(refUrl), load(buildUrl)]);
  const W = a.naturalWidth, H = a.naturalHeight;
  const bh = Math.round(b.naturalHeight * W / b.naturalWidth);
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ca = cv(W, H), cb = cv(W, H), cd = cv(W, H);
  ca.getContext('2d').drawImage(a, 0, 0);
  const xb = cb.getContext('2d'); xb.fillStyle = '#fff'; xb.fillRect(0, 0, W, H); xb.drawImage(b, 0, 0, W, bh);
  const da = ca.getContext('2d').getImageData(0, 0, W, H).data, db = xb.getImageData(0, 0, W, H).data;
  const xd = cd.getContext('2d'); const out = xd.createImageData(W, H); const o = out.data;
  let good = 0; const strip = Math.max(20, Math.round(H / 20)); const strips = [];
  for (let y = 0; y < H; y++) {
    const s = Math.floor(y / strip); strips[s] = strips[s] || { top: s * strip, bad: 0, n: 0 };
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const dist = Math.hypot(da[i] - db[i], da[i + 1] - db[i + 1], da[i + 2] - db[i + 2]);
      const ok = dist <= tol; if (ok) good++; else strips[s].bad++; strips[s].n++;
      const g = (da[i] + da[i + 1] + da[i + 2]) / 3 * 0.35 + 160;
      o[i] = ok ? g : 255; o[i + 1] = ok ? g : 40; o[i + 2] = ok ? g : 40; o[i + 3] = 255;
    }
  }
  xd.putImageData(out, 0, 0);
  const cc = cv(W * 3 + 40, H); const xc = cc.getContext('2d'); xc.fillStyle = '#888'; xc.fillRect(0, 0, cc.width, H);
  xc.drawImage(ca, 0, 0); xc.drawImage(cb, W + 20, 0); xc.drawImage(cd, W * 2 + 40, 0);
  const worst = strips.map((s) => ({ top: s.top, height: strip, mismatch: +(s.bad / s.n * 100).toFixed(1) })).sort((p, q) => q.mismatch - p.mismatch).slice(0, 5);
  return { score: +(good / (W * H) * 100).toFixed(2), heightRatio: +(bh / H).toFixed(3), worst, diff: cd.toDataURL('image/png'), compare: cc.toDataURL('image/png') };
}, { refUrl, buildUrl, tol });
await browser.close();
writeFileSync(join(outDir, 'diff.png'), Buffer.from(res.diff.split(',')[1], 'base64'));
writeFileSync(join(outDir, 'compare.png'), Buffer.from(res.compare.split(',')[1], 'base64'));
const report = { score: res.score, tolerance: tol, renderWidth: width, buildToReferenceHeight: res.heightRatio, worstStrips: res.worst, files: { build: 'build.png', diff: 'diff.png', compare: 'compare.png' } };
writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (Math.abs(res.heightRatio - 1) > 0.05) console.log('Note: build height differs from the reference by more than 5%. Fix section heights first; the score is unreliable until then.');
