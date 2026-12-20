// Set SBS_WIDTH=820 (env) to crop other widths.
// Side-by-side crops: node sbs.mjs <ref> <build.png> <outdir> y0:y1 [y0:y1 ...]
// Writes <outdir>/sbs-<y0>.png with reference on the left, build on the right, scaled to 50%.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { extname, join, resolve } from 'path';
const [ref, build, out, ...ranges] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const url = (f) => `data:${extname(f).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg'};base64,${readFileSync(resolve(f)).toString('base64')}`;
const b = await chromium.launch();
const p = await b.newPage();
for (const r of ranges) {
  const [y0, y1] = r.split(':').map(Number);
  const data = await p.evaluate(async ({ a, c, y0, y1, WW }) => {
    const load = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = u; });
    const [A, B] = await Promise.all([load(a), load(c)]);
    const h = y1 - y0, s = 0.5, W = WW;
    const cv = document.createElement('canvas'); cv.width = W * 2 * s + 10; cv.height = h * s;
    const g = cv.getContext('2d'); g.fillStyle = '#f00'; g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(A, 0, y0, W, h, 0, 0, W * s, h * s);
    g.drawImage(B, 0, y0, W, h, W * s + 10, 0, W * s, h * s);
    return cv.toDataURL('image/png').split(',')[1];
  }, { a: url(ref), c: url(build), y0, y1, WW: Number(process.env.SBS_WIDTH || 1440) });
  writeFileSync(join(out, `sbs-${y0}.png`), Buffer.from(data, 'base64'));
}
await b.close();
console.log('ok');
