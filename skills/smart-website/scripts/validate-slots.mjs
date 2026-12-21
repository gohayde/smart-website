#!/usr/bin/env node
// Validates content JSON against a base template's slots.schema.json BEFORE building.
//   node validate-slots.mjs --schema templates/<base>/slots.schema.json --content content/ --assets public/assets/
// Schema shape (see references/base-templates.md): { "files": { "site.json": { "slots": { "<dot.path>": { "type": "text|list|image|url|phone|bool", "required": true, "maxWords": 8, "maxChars": 60, "min": 3, "max": 8, "aspect": "4:5", "requiredWhen": "sections.reviews.enabled" } } } } }
// Prints one error per line as <file> <slot> <problem>. Exit 1 on any error.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const a = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const schema = JSON.parse(readFileSync(a('--schema'), 'utf8')); const dir = a('--content', 'content'); const assets = a('--assets', 'public/assets');
// get() returns the value; a path through an array (services[].title) returns the list of values, one per item.
const get = (o, p) => { const walk = (x, ks) => { if (x == null) return undefined; if (!ks.length) return x; const [k, ...r] = ks; if (k.endsWith('[]')) { const a = x[k.slice(0, -2)]; if (!Array.isArray(a)) return undefined; return r.length ? a.map(i => walk(i, r)) : a; } return walk(x[k], r); }; return walk(o, p.split('.')); };
const errors = []; const bad = /\[[A-Z _]+\]|lorem ipsum|\$\[PRICE\]|TODO|TBD|your business/i;
for (const [file, spec] of Object.entries(schema.files || {})) {
  const fp = join(dir, file); if (!existsSync(fp)) { errors.push(`${file} - file missing`); continue; }
  const json = JSON.parse(readFileSync(fp, 'utf8'));
  for (const [slot, r] of Object.entries(spec.slots || {})) {
    const v = get(json, slot); const needed = r.required && (!r.requiredWhen || get(json, r.requiredWhen) === true);
    if (v === undefined || v === '' || (Array.isArray(v) && !v.length)) { if (needed) errors.push(`${file} ${slot} - required slot empty`); continue; }
    const s = typeof v === 'string' ? v : JSON.stringify(v);
    if (bad.test(s)) errors.push(`${file} ${slot} - placeholder or leftover text`);
    if (slot.includes('[]') && Array.isArray(v)) for (const it of v.flat(Infinity)) { if (typeof it !== 'string') continue; if (r.required && !it.trim()) errors.push(`${file} ${slot} - an item is empty`); if (r.maxWords && it.trim().split(/\s+/).length > r.maxWords) errors.push(`${file} ${slot} - an item is over ${r.maxWords} words: "${it.slice(0, 30)}"`); if (r.maxChars && it.length > r.maxChars) errors.push(`${file} ${slot} - an item is over ${r.maxChars} characters`); }
    if (r.maxWords && typeof v === 'string' && v.trim().split(/\s+/).length > r.maxWords) errors.push(`${file} ${slot} - over ${r.maxWords} words`);
    if (r.maxChars && typeof v === 'string' && v.length > r.maxChars) errors.push(`${file} ${slot} - over ${r.maxChars} characters`);
    if (Array.isArray(v)) { if (r.min && v.length < r.min) errors.push(`${file} ${slot} - needs at least ${r.min} items`); if (r.max && v.length > r.max) errors.push(`${file} ${slot} - at most ${r.max} items`); }
    for (const one of (Array.isArray(v) && r.type === 'image' ? v : [v])) { if (r.type === 'image' && typeof one === 'string' && !/^https?:/.test(one) && !existsSync(join(assets, one.replace(/\\/g, '/').replace(/^.*assets\//, '')))) errors.push(`${file} ${slot} - image file not found: ${one}`); }
    if (r.type === 'phone' && typeof v === 'string' && !/^\+?[\d\s()-]{7,}$/.test(v)) errors.push(`${file} ${slot} - not a phone number`);
    if (r.type === 'bool' && typeof v !== 'boolean') errors.push(`${file} ${slot} - must be true or false`);
    if (r.type === 'url' && typeof v === 'string' && !/^(https?:|tel:|mailto:|\/|#)/.test(v)) errors.push(`${file} ${slot} - not a valid link`);
  }
}
if (errors.length) { console.log(errors.join('\n')); console.log(`\n${errors.length} problem(s). Fix before building.`); process.exit(1); }
console.log('slots ok');
