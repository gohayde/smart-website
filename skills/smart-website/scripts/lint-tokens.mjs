#!/usr/bin/env node
// Token and wording lint. Run in phases 6, 7 and 8 (receipt id lint-tokens). Exit 1 on any failure.
//   node lint-tokens.mjs [--src src] [--content content] [--design DESIGN.md] [--allow "Font A,Font B"]
// Fails on: raw hex outside :root (and outside the token file); more than two font families; banned fonts without a written
// exception (in --allow, DESIGN.md, CONTEXT.md or private/LOOK.json); border-radius other than the declared pair
// (var(--radius-surface), var(--radius-control)), 0, 50% or full-round values; inline colour in markup; spacing values off
// the scale (use var(--space-*) or 0/auto/%); DESIGN.md frontmatter tokens that differ from CSS :root; banned UI words.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { parseDesignSurfaces, BANNED_FONTS, readFontExceptions } from './surface-lib.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const src = arg('--src', 'src'), contentDir = arg('--content', 'content'), design = arg('--design', 'DESIGN.md');
const allowCli = arg('--allow', '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const problems = [];
const walk = (d, o = []) => { if (!existsSync(d)) return o; for (const f of readdirSync(d)) { if (f === 'node_modules' || f.startsWith('.')) continue; const p = join(d, f); statSync(p).isDirectory() ? walk(p, o) : o.push(p); } return o; };
const files = walk(src).filter(f => ['.css', '.scss', '.astro', '.tsx', '.jsx', '.vue', '.svelte', '.html'].includes(extname(f)));
const hex = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g;
const fams = new Set(); const rootVars = {};
for (const f of files) {
  const txt = readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  // collect :root custom properties (the token definitions)
  for (const m of txt.matchAll(/(?::root|@theme(?:\s+inline)?)\s*\{([^}]*)\}/g)) for (const v of m[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) rootVars[v[1]] = v[2].trim().toLowerCase();
  const stripped = txt.replace(/(?::root|@theme(?:\s+inline)?)\s*\{[^}]*\}/g, m => '\n'.repeat((m.match(/\n/g) || []).length));
  stripped.split('\n').forEach((l, i) => {
    const at = `${f}:${i + 1}`;
    if (/^\s*(\/\/|\/\*|\*)/.test(l) || /href=["']#|url\(#/.test(l)) return;
    const hm = l.match(hex); if (hm && /(color|background|border|fill|stroke|shadow|gradient|outline)/i.test(l)) problems.push(`${at} raw colour ${hm[0]} outside :root; use a token`);
    const ff = l.match(/font-family\s*:\s*([^;}]+)/i); if (ff && !/var\(/.test(ff[1])) ff[1].split(',').map(s => s.replace(/["']/g, '').trim().toLowerCase()).filter(s => s && !/^(serif|sans-serif|monospace|system-ui|inherit|ui-\w+|-apple-system|blinkmacsystemfont)$/.test(s)).slice(0, 1).forEach(x => fams.add(x));
    const br = l.match(/border-radius\s*:\s*([^;}]+)/i); if (br) { const v = br[1].trim(); if (!/^(var\(--(radius-(surface|control)|button-radius)\)(\s+var\(--(radius-(surface|control)|button-radius)\))*|0|0px|50%|9999px|999px|100%|inherit|none)$/i.test(v)) problems.push(`${at} border-radius "${v}" is not the declared pair (--radius-surface, --radius-control), 0 or full round`); }
    const sp = l.match(/(?:^|[\s;{"'])(padding|margin|gap|row-gap|column-gap)(?:-(?:top|bottom|left|right|inline|block))?\s*:\s*([^;}"']+)/i); if (sp) { const v = sp[2].trim(); if (/\d(px|rem|em)\b/.test(v) && !/var\(--space/.test(v) && !/^0(px)?$/.test(v) && !/^(clamp|min|max|calc)\(/.test(v) && !/^[12]px$/.test(v)) problems.push(`${at} ${sp[1]} "${v}" is off the spacing scale; use var(--space-1..4)`); }
    if (/style=["'][^"']*(color|background)\s*:/i.test(l)) problems.push(`${at} inline colour in markup; use a token class`);
    if (/>\s*(Pages|Click here|Submit)\s*</i.test(l) || /\b(?:aria-label|title)="(Pages|Click here|Submit)"/i.test(l)) problems.push(`${at} banned UI word (see references/wording-rules.md)`);
  });
}
{ const rf = new Set(Object.entries(rootVars).filter(([k, v]) => /^--(font|ff|family)/.test(k) && !/(size|weight|line|tracking|leading)/.test(k) && !/^var\(/.test(v) && !/^(ui-)?(monospace|mono|serif|sans-serif|system-ui)/.test(v.trim())).map(([, v]) => v.split(',')[0].replace(/["']/g, '').trim())); rf.forEach(x => fams.add(x)); }
if (fams.size > 2) problems.push(`more than two font families declared: ${[...fams].join(', ')}`);
// Banned fonts check (respects --allow and written exceptions in DESIGN.md / CONTEXT.md / private/LOOK.json)
{
  const allowedFonts = new Set([...allowCli, ...readFontExceptions({ design })]);
  for (const fam of fams) {
    const clean = fam.replace(/\s+variable$/i, '').trim().toLowerCase();
    if (BANNED_FONTS.includes(clean) && !allowedFonts.has(clean)) {
      problems.push(`banned font "${fam}" declared without a written client exception in CONTEXT.md/DESIGN.md (or --allow "${fam}")`);
    }
  }
}
// DESIGN.md frontmatter vs CSS :root (skips metadata key default-surface; supports legacy Rambrij colors: frontmatter)
if (existsSync(design)) {
  const ds = parseDesignSurfaces(design);
  const fm = (readFileSync(design, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
  const tb = (fm.match(/tokens:\s*\n((?:[ \t]+.*\n?)+)/) || [])[1] || '';
  const decl = {};
  for (const l of tb.split('\n')) {
    const m = l.match(/^\s*['"]?(--?[\w-]+|[\w-]+)['"]?\s*:\s*['"]?([^'"#]+?|#[0-9a-fA-F]+)['"]?\s*$/);
    if (!m) continue;
    const rawKey = m[1].replace(/^--/, '').toLowerCase();
    if (rawKey === 'default-surface' || rawKey === 'allow-fonts' || rawKey === 'font-exceptions') continue;
    decl[m[1].startsWith('--') ? m[1].toLowerCase() : '--' + rawKey] = m[2].trim().toLowerCase();
  }
  if (!Object.keys(decl).length) {
    if (ds.mode !== 'legacy-colors') problems.push(`${design} frontmatter has no tokens: block to compare with CSS :root`);
  } else if (Object.keys(rootVars).length) {
    for (const [k, v] of Object.entries(decl)) {
      if (!(k in rootVars)) problems.push(`${design} token ${k} is not defined in CSS :root`);
      else if (rootVars[k].replace(/\s+/g, '') !== v.replace(/\s+/g, '')) problems.push(`token ${k}: DESIGN.md says ${v} but CSS :root says ${rootVars[k]}`);
    }
  }
}
// Buttons must match the style sheet, and text on a light accent needs the dark ink token (v0.6.0).
{
  const decl2 = {}; if (existsSync(design)) { const fm = (readFileSync(design, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/) || [])[1] || ''; for (const l of fm.split('\n')) { const m = l.match(/^\s*['"]?(--?[\w-]+|[\w-]+)['"]?\s*:\s*['"]?(#[0-9a-fA-F]{3,8}|[^'"#\n]+?)['"]?\s*$/); if (m) decl2[m[1].replace(/^--/, '')] = m[2].trim().toLowerCase(); } }
  const lum = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const accentHex = (decl2.accent || rootVars['--accent'] || '').match(/^#[0-9a-f]{3,8}$/i) ? (decl2.accent || rootVars['--accent']) : null; const lightAccent = accentHex && lum(accentHex) > 0.4;
  const bt = { radius: decl2['button-radius'], padding: decl2['button-padding'], height: decl2['button-height'] };
  for (const f of files.filter(f => /\.(css|scss|astro)$/.test(f))) {
    const txt = readFileSync(f, 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of txt.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
      const sel = m[1].trim(), body = m[2]; if (/^(:root|@theme)/.test(sel)) continue; const get = k => ((body.match(new RegExp('(?:^|[;\\s])' + k + '\\s*:\\s*([^;]+)', 'i')) || [])[1] || '').trim().toLowerCase();
      const isBtnSubject = sel.split(',').some(s => { const leaf = s.trim().split(/[\s>+~]+/).pop() || ''; return /(^|[.#])(btn|button)([-\w]*)(\b|$)/i.test(leaf) && !/:(hover|focus|active|before|after)/i.test(leaf); });
      if (isBtnSubject) {
        for (const [k, tok] of [['border-radius', bt.radius], ['padding', bt.padding], ['height', bt.height]]) { const v = get(k); if (tok && v && !/^var\(/.test(v) && v.replace(/\s+/g, '') !== tok.replace(/\s+/g, '')) problems.push(`${f}: button style "${sel.slice(0, 40)}" has ${k} ${v}, the style sheet says ${tok} (--button-${k.replace('border-', '')})`); }
      }
      if (lightAccent) { const bg = get('background-color') || get('background'); if (/var\(--accent(?!-ink)[\w-]*\)/.test(bg) || (accentHex && bg.includes(accentHex.toLowerCase()))) { const c = get('color'); const isTinyDim = v => { const dm = (v || '').match(/^(\d+(?:\.\d+)?)(px|rem|em)$/); if (!dm) return false; const px = dm[2] === 'px' ? parseFloat(dm[1]) : parseFloat(dm[1]) * 16; return px > 0 && px <= 10; }; const isEmptyPseudo = /:{1,2}(?:before|after)\b/i.test(sel) && /^['"]['"]$/.test(get('content')); const isDecor = !c && (isEmptyPseudo || /^0(px|rem|em)?$/.test(get('font-size')) || ((isTinyDim(get('width')) || isTinyDim(get('height'))) && !get('font-size') && !get('padding'))); if (!isDecor && !/var\(--(ink|dark|text-dark|on-accent|ink-dark)[\w-]*\)/.test(c)) problems.push(`${f}: "${sel.slice(0, 40)}" puts text on the light accent ${accentHex} without the dark ink token (set color: var(--ink) or var(--on-accent))`); } }
    }
  }
}
// banned UI words in content JSON (exact strings)
const BAN = [/^pages$/i, /^click here$/i, /^submit$/i, /^whatsapp$/i, /^call$/i, /^email$/i, /^learn more$/i];
const scan = (o, f, path = '') => { if (typeof o === 'string') { const t = o.trim(); if (/(^|\.)(cta|button|label|text|heading|title)$/i.test(path) || /\.cta\.text$/.test(path)) { if (BAN.some(r => r.test(t))) problems.push(`${f} ${path}: "${t}" is a banned UI word or a channel name (use "Quick links", or an action like "Book your visit")`); } } else if (Array.isArray(o)) o.forEach((x, i) => scan(x, f, `${path}[${i}]`)); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) scan(v, f, path ? `${path}.${k}` : k); };
for (const f of walk(contentDir).filter(f => f.endsWith('.json'))) { try { scan(JSON.parse(readFileSync(f, 'utf8')), f); } catch { problems.push(`${f} is not valid JSON`); } }
if (!files.length) problems.push(`no source files found under ${src}`);
if (problems.length) { console.log('LINT-TOKENS FAIL\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('lint-tokens ok');
