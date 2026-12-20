#!/usr/bin/env node
// Measure a reference image: exact palette (from pixels), suggested color roles,
// and horizontal section bands. Writes tokens JSON. No deps beyond Playwright.
// Usage: node measure.mjs <reference.png> [--out clone/tokens.json] [--colors 8]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { try { ({ chromium } = require(require.resolve('playwright', { paths: [process.cwd()] }))); } catch { console.error('Playwright is missing. In the project folder run: npm i -D playwright && npx playwright install chromium'); process.exit(1); } }

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
if (!file) { console.error('Usage: node measure.mjs <reference.png> [--out tokens.json] [--colors 8]'); process.exit(1); }
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const out = resolve(opt('--out', 'clone/tokens.json'));
const nColors = Number(opt('--colors', 8));
const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }[extname(file).toLowerCase()] || 'image/png';
const dataUrl = `data:${mime};base64,${readFileSync(file).toString('base64')}`;

const browser = await chromium.launch();
const page = await browser.newPage();
const result = await page.evaluate(async ({ dataUrl, nColors }) => {
  const img = new Image(); img.src = dataUrl; await img.decode();
  const w = img.naturalWidth, h = img.naturalHeight;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, w, h).data;
  const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const lum = (r, g, b) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const contrast = (a, b) => { const [x, y] = [lum(...a), lum(...b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const sat = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx === 0 ? 0 : (mx - mn) / mx; };
  // 1) quantize to 4 bits/channel buckets, keep running sums for exact average color
  const buckets = new Map(); const step = Math.max(1, Math.floor(Math.sqrt((w * h) / 400000)));
  let total = 0;
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
    const i = (y * w + x) * 4; const r = d[i], g = d[i + 1], b = d[i + 2];
    const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const e = buckets.get(k) || [0, 0, 0, 0]; e[0] += r; e[1] += g; e[2] += b; e[3]++; buckets.set(k, e); total++;
  }
  // 2) merge near buckets (distance < 28) greedily by size
  const list = [...buckets.values()].map((e) => ({ rgb: [e[0] / e[3], e[1] / e[3], e[2] / e[3]], n: e[3] })).sort((a, b) => b.n - a.n);
  const merged = [];
  for (const it of list) {
    const m = merged.find((p) => Math.hypot(p.rgb[0] - it.rgb[0], p.rgb[1] - it.rgb[1], p.rgb[2] - it.rgb[2]) < 28);
    if (m) { const t = m.n + it.n; m.rgb = m.rgb.map((v, j) => (v * m.n + it.rgb[j] * it.n) / t); m.n = t; } else merged.push({ ...it });
  }
  merged.sort((a, b) => b.n - a.n);
  const palette = merged.slice(0, nColors).map((p) => ({ hex: hex(...p.rgb), share: +(p.n / total * 100).toFixed(2), saturation: +sat(...p.rgb).toFixed(2), rgb: p.rgb.map(Math.round) }));
  // 3) roles
  const bg = palette[0];
  const textPool = merged.filter((p) => p.n / total > 0.002).sort((a, b) => contrast(b.rgb, bg.rgb) - contrast(a.rgb, bg.rgb));
  const near = (p, q) => q && Math.hypot(p.rgb[0] - q.rgb[0], p.rgb[1] - q.rgb[1], p.rgb[2] - q.rgb[2]) < 40;
  // accent: saturated, not the background or text color
  const accentPool = merged.filter((p) => p.n / total > 0.002 && sat(...p.rgb) > 0.45 && !near(p, bg) && !near(p, textPool[0]));
  const accent = accentPool.sort((a, b) => sat(...b.rgb) * Math.log(b.n) - sat(...a.rgb) * Math.log(a.n))[0];
  const roles = { background: bg.hex, text: textPool[0] ? hex(...textPool[0].rgb) : null, accent: accent ? hex(...accent.rgb) : null,
    surface: palette.find((p) => p.hex !== bg.hex && contrast(p.rgb, bg.rgb) < 1.6)?.hex || null };
  // 4) section bands: row signature = average color; split where it jumps
  const rows = [];
  // sample a thin strip at both outer edges (6% in), where headlines and cards rarely reach
  const xs = [Math.floor(w * 0.06), Math.floor(w * 0.07), Math.floor(w * 0.93), Math.floor(w * 0.94)];
  for (let y = 0; y < h; y++) { let r = 0, g = 0, b = 0; for (const x of xs) { const i = (y * w + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; } rows.push([r / xs.length, g / xs.length, b / xs.length]); }
  const bands = []; let start = 0;
  for (let y = 1; y < h; y++) {
    const a = rows[y - 1], b = rows[y]; const jump = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    if (jump > 40 && y - start > 40) { bands.push({ top: start, height: y - start, color: hex(...rows[start + Math.floor((y - start) / 2)]) }); start = y; }
  }
  bands.push({ top: start, height: h - start, color: hex(...rows[start + Math.floor((h - start) / 2)]) });
  return { image: { width: w, height: h }, palette, roles, bands };
}, { dataUrl, nColors });
await browser.close();
result.source = file;
result.note = 'Colors are read from pixels (exact, minus JPEG noise). Roles are a first guess: confirm by eye. Bands = background color changes, a rough guide to section heights at this image width.';
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(result, null, 2));
console.log(JSON.stringify({ roles: result.roles, palette: result.palette.map((p) => `${p.hex} ${p.share}%`), bands: result.bands.length, out }, null, 2));
