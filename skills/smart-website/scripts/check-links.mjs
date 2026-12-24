#!/usr/bin/env node
// Old pages and dead routes. Why: when a redesign replaces a site, old pages stayed linked from the new Home. Rule: no internal link and
// no built route may point to a page that is not in SITEMAP.json. Pages not built yet live in private/later.md and are not linked.
//   node check-links.mjs [--dist dist] [--sitemap SITEMAP.json] [--out private/check-links.json]
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : d; };
const ag = existsSync('AGENTS.md') ? readFileSync('AGENTS.md', 'utf8') : ''; const dist = arg('--dist', ((ag.match(/^\s*(?:[-*]\s+)?(?:\*\*)?Build output(?:\*\*)?:\s*(?:\*\*)?\s*`?([\w./-]+)/im) || [])[1] || 'dist').replace(/\/$/, ''));
const out = arg('--out', 'private/check-links.json'); const problems = [];
let sm = null; try { sm = JSON.parse(readFileSync(arg('--sitemap', 'SITEMAP.json'), 'utf8')); } catch {}
if (!sm || !Array.isArray(sm.pages)) { console.log('CHECK-LINKS FAIL\n- SITEMAP.json is missing or has no pages[]'); process.exit(1); }
const cleanR = r => ('/' + String(r).split(/[?#]/)[0].replace(/index\.html$/, '').replace(/\.html$/, '').replace(/^\/+|\/+$/g, '')).replace(/\/$/, '') || '/';
const homeOnly = !/Scope:\s*full/i.test(existsSync('SCOPE.md') ? readFileSync('SCOPE.md', 'utf8') : ''); // Home first is the default: until pages are open only Home (and 404) may be built
const allowed = new Set((homeOnly ? sm.pages.filter(p => !p.slug || /^\/?(home)?\/?$/.test(p.slug)) : sm.pages.filter(p => p.in_scope !== false)).map(p => cleanR(p.slug || '/'))); allowed.add('/'); allowed.add('/404');
const later = existsSync('private/later.md') ? readFileSync('private/later.md', 'utf8') : '';
const walk = (d, o = []) => { if (!existsSync(d)) return o; for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p, o) : /\.html$/.test(p) && o.push(p); } return o; };
const pages = walk(dist); const built = new Set(pages.map(f => cleanR(f.slice(dist.length).replace(/\\/g, '/')))); if (!pages.length) problems.push(`no built pages in ${dist}/ (run the build first)`);
for (const r of allowed) { if (r !== '/404' && !built.has(r)) problems.push(`route ${r} is in scope (SITEMAP.json) but is not built in ${dist}/; build it, or mark it in_scope:false and list it in private/later.md`); }
for (const f of pages) {
  const route = cleanR(f.slice(dist.length).replace(/\\/g, '/')); if (!allowed.has(route)) problems.push(`built route ${route} is not in SITEMAP.json (an old page? remove it from the build)`);
  const h = readFileSync(f, 'utf8'); for (const m of h.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi)) { const u = m[1]; if (/^(https?:|mailto:|tel:|sms:|javascript:|#|\/\/)/i.test(u) || /\.(pdf|png|jpe?g|svg|webp|xml|txt|ico|css|js)$/i.test(u)) continue; const r = cleanR(u.startsWith('/') ? u : join(dirname(route), u).replace(/\\/g, '/')); if (!allowed.has(r)) problems.push(`${route} links to ${u}, which is not in SITEMAP.json${later.includes(r) ? ' (it is parked in private/later.md; do not link it yet)' : ''}`); else if (!built.has(r)) problems.push(`${route} links to ${u}, a page that is not built yet. Pages not built yet stay in private/later.md and are not linked`); }
}
const uniq = [...new Set(problems)]; mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, JSON.stringify({ routes: pages.length, problems: uniq, at: new Date().toISOString() }, null, 2) + '\n');
if (uniq.length) { console.log('CHECK-LINKS FAIL\n- ' + uniq.slice(0, 25).join('\n- ')); process.exit(1); }
console.log(`check-links ok (${pages.length} pages, every link is in SITEMAP.json)`);
