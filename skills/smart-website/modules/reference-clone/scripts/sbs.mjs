// Side-by-side crops of a reference image and a build screenshot.
//   node sbs.mjs <ref> <build.png> <outdir> y0:y1 [y0:y1 ...]          same y range in both (after scaling both to the same width)
//   node sbs.mjs <ref> <build.png> <outdir> 0:900@1100:2000            different range per image: ref 0-900, build 1100-2000 (use when content shifts sections)
//   node sbs.mjs <ref> <build.png> <outdir> --full                     whole pages side by side, each scaled to fit 1600 px tall
// Both images are scaled to SBS_WIDTH (default 1440) wide first, so crops line up even if the sizes differ.
// Writes <outdir>/sbs-<n>.png, reference left, build right, 50% scale (full mode: fit).
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { extname, join, resolve } from 'path';
const req = createRequire(join(process.cwd(), 'noop.js'));
let chromium; try { ({ chromium } = req('playwright')); } catch { ({ chromium } = await import('playwright')); }
const [ref, build, out, ...ranges] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const url = (f) => `data:${extname(f).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg'};base64,${readFileSync(resolve(f)).toString('base64')}`;
const W = Number(process.env.SBS_WIDTH || 1440);
const b = await chromium.launch(); const p = await b.newPage();
const jobs = ranges.includes('--full') ? [{ full: true }] : ranges.map((r) => { const [ra, rb] = r.split('@'); const [a0, a1] = ra.split(':').map(Number); const [b0, b1] = (rb || ra).split(':').map(Number); return { a0, a1, b0, b1 }; });
let n = 0;
for (const j of jobs) {
  const data = await p.evaluate(async ({ a, c, j, W }) => {
    const load = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = u; });
    const [A, B] = await Promise.all([load(a), load(c)]);
    const sa = W / A.naturalWidth, sb = W / B.naturalWidth;       // scale each to width W
    let s = 0.5, ha, hb, a0 = 0, b0 = 0;
    if (j.full) { ha = A.naturalHeight * sa; hb = B.naturalHeight * sb; s = Math.min(0.5, 1600 / Math.max(ha, hb)); }
    else { a0 = j.a0; b0 = j.b0; ha = j.a1 - j.a0; hb = j.b1 - j.b0; }
    const h = Math.max(ha, hb);
    const cv = document.createElement('canvas'); cv.width = Math.round(W * 2 * s + 10); cv.height = Math.round(h * s);
    const g = cv.getContext('2d'); g.fillStyle = '#f00'; g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(A, 0, a0 / sa, A.naturalWidth, ha / sa, 0, 0, W * s, ha * s);
    g.drawImage(B, 0, b0 / sb, B.naturalWidth, hb / sb, W * s + 10, 0, W * s, hb * s);
    return cv.toDataURL('image/png').split(',')[1];
  }, { a: url(ref), c: url(build), j, W });
  writeFileSync(join(out, `sbs-${W}-${++n}.png`), Buffer.from(data, 'base64'));
}
await b.close(); console.log('ok', n);
