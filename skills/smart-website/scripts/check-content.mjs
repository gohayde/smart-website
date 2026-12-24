#!/usr/bin/env node
// Content completeness. Why: looks are not enough; the client must feel the whole message is there. For a local service business the pages
// must answer who, what, proof, how to reach and book, where, questions, trust and legal (references/content-checklist.md). Each row is
// found, missing or not applicable (with a reason in private/content-na.json). A missing row becomes ONE card: "<client> has not told us X;
// leave it out or ask?". Also the structure rule: one idea per section, no section repeating another, the order follows the visitor's
// questions (what is this, can I trust it, what will it cost, how do I book).
//   node check-content.mjs [--src content|dist] [--out private/content-check.json]
import { existsSync, readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { sourceTexts, isHealthTrade } from './brief-lib.mjs';
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : d; };
const jr = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
export const ROWS = [
  ['who', 'name', /\b(dr|mr|mrs|ms)\.?\s+\w+|\bmy name\b|\bi'?m\s+\w+|\bmeet\b|\bour (team|story|founder|owner)\b|\bfounded by\b|\bowner\b/i], ['who', 'credentials', /\b(d\.?c\.?|phd|licen[sc]ed|certified|degree|diploma|graduat\w+|doctor of|qualified|fellow\w*|accredited|apprentice\w*|insured|bonded)\b/i, 'reg'],
  ['who', 'years', /\b\d+\+?[\s-]*years?\b|\bsince\s+(19|20)\d\d/i], ['who', 'story', /\b(my story|about me|why i|i started|career|journey|background|trained)\b/i],
  ['who', 'photo', /portrait|headshot|photo of|team photo|our team|about[-_]?(me|us)?[-\w]*\.(jpe?g|png|webp|avif)/i], ['who', 'different', /\b(different|unlike|what makes|approach|philosophy|i believe|my method)\b/i],
  ['what', 'services', /\b(services?|treatments?|conditions?|we treat|i treat|what we do)\b/i], ['what', 'visit', /\b(what to expect|your visit|first (visit|appointment|session)|during (the|your) (visit|session)|how it works)\b/i],
  ['what', 'for-whom', /\b(who (it'?s|is it) for|suitable for|ideal for|if you (have|suffer|are)|patients? (like|who))\b/i], ['what', 'duration', /\b\d+[\s-]*(min(ute)?s?|hours?)\b/i],
  ['what', 'cost', /\b(aed|usd|dhs?|\$|€|£)\s*\d|\d+\s*(aed|dhs?)\b|\b(fees?|price|pricing|cost)\b/i], ['what', 'bring', /\b(what to bring|bring (your|any|a)|please bring|wear|what to (have )?ready|before (our|your) visit|before we arrive|have ready|clear [a-z -]{0,25}access)\b/i],
  ['proof', 'reviews', /\b(reviews?|testimonials?|patients say|what (people|clients|patients) say)\b/i], ['proof', 'rating', /\b\d(\.\d)?\s*(\/\s*5|stars?)\b|\brated\b/i], ['proof', 'associations', /\b(member of|association|society|board|accredited|affiliat\w+|registered with)\b/i],
  ['reach', 'cta', ctaRe()], ['reach', 'phone', /\+?\d[\d\s().-]{7,}\d/], ['reach', 'whatsapp', /whatsapp|wa\.me/i], ['reach', 'hours', /\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b[^.\n]{0,30}\d|\bopening hours\b|\bhours\b/i],
  ['reach', 'response-time', /\b(reply|respond|response|get back to you|within \d+)\b/i], ['reach', 'parking-arrival', /\b(parking|park\b|how to (get|find|arrive)|entrance|reception|lift|floor|valet|metro)\b/i],
  ['where', 'address', /\b(street|st\.|road|rd\.|tower|building|floor|suite|plaza|avenue|boulevard|district)\b/i], ['where', 'map', /google\.[a-z]{2,}(?:\.[a-z]{2,})?\/maps|maps\.google\.[a-z]{2,}(?:\.[a-z]{2,})?|maps\.app|goo\.gl\/maps|<iframe/i], ['where', 'directions', /\bdirections?\b|get directions/i],
  ['where', 'landmarks', /\b(near|next to|opposite|behind|close to|minutes from|metro|mall|landmark)\b/i], ['where', 'area-served', areaRe()],
  ['questions', 'faq', /\b(faq|frequently asked|common questions|questions)\b/i], ['questions', 'payment', /\b(payment|we accept|pay (by|with|in)|visa|mastercard|cash|apple pay|card)\b/i], ['questions', 'insurance', /\binsurance\b/i, 'reg'], ['questions', 'first-visit-steps', /\b(first (visit|appointment|session)|step 1|step one|what happens)\b/i],
  ['legal', 'privacy', /\bprivacy\b/i], ['legal', 'terms', /\bterms\b/i], ['legal', 'regulator', /\b(dha|doh|haad|mohap|gmc|ahpra|board|regulat\w+|licen[sc]e (no|number)|disclaimer|permit)\b/i, 'reg'],
];
// The main CTA label comes from the project (Sticky CTA: <label> in private/REQUIRED-SECTIONS.md), never a built-in word.
function ctaRe() { try { const m = readFileSync('private/REQUIRED-SECTIONS.md', 'utf8').match(/sticky\s*cta\s*:\s*(.+)/i); if (m && m[1].trim()) return new RegExp(m[1].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); } catch {} return /(?!)/; }
// Where the business works: the client's own city and areas (docs/claims-vocab.json "places", or SCOPE.md "City:"), plus the general wording. No city is built in.
function areaRe() { const extra = []; try { const m = readFileSync('SCOPE.md', 'utf8').match(/^\s*(?:city|area served|areas)\s*:\s*(.+)$/im); if (m) extra.push(...m[1].split(/[,/]/).map(x => x.trim()).filter(Boolean)); } catch {} try { extra.push(...(JSON.parse(readFileSync('docs/claims-vocab.json', 'utf8')).places || [])); } catch {} const esc = x => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return new RegExp('\\b(serving|we serve|areas? (we )?serve\\w*|based in|located in|across|neighbou?rhoods?' + extra.map(x => '|' + esc(x)).join('') + ')\\b', 'i'); }
const ORDER = { what: 0, trust: 1, cost: 2, book: 3 };
const src = arg('--src', existsSync('dist') ? 'dist' : 'content');
const out = arg('--out', src === 'content' ? 'private/content-check.json' : `private/content-check-${src.replace(/[^a-z0-9]+/gi, '-')}.json`);
const built = src !== 'content' ? sourceTexts(src) : [];
const texts = src === 'content' ? sourceTexts('content') : [...sourceTexts('content'), ...built]; const corpus = texts.map(t => t.text).join('\n');
const na = jr('private/content-na.json') || {}; const rows = []; const problems = [];
if (src !== 'content' && !built.length) problems.push(`no built HTML pages found in ${src}`);
for (const [grp, id, re, scope] of ROWS) { const key = `${grp}/${id}`; if (na[key] || na[id]) rows.push({ row: key, status: 'not applicable', reason: na[key] || na[id] }); else if (re.test(corpus)) rows.push({ row: key, status: 'found' }); else if (scope === 'reg' && !isHealthTrade()) rows.push({ row: key, status: 'not applicable', reason: 'only a regulated or health trade needs this row (SCOPE.md Trade: line); no card' }); else { rows.push({ row: key, status: 'missing' }); problems.push(`missing: ${key}. One card: "the client has not told us this; leave it out or ask?"`); } }
const sm = jr('SECTION-MAP.json');
if (sm && sm.routes) for (const [slug, list] of Object.entries(sm.routes)) {
  const seen = new Map(); let last = -1;
  for (const r of list) {
    const k = String(r.headline || r.job || '').toLowerCase().trim(); if (k) { if (seen.has(k)) problems.push(`structure: page "${slug}" repeats "${k}" in sections ${seen.get(k)} and ${r.section_id} (one idea per section)`); else seen.set(k, r.section_id); }
    if (r.visitor_question && r.visitor_question in ORDER) { if (ORDER[r.visitor_question] < last) problems.push(`structure: page "${slug}" section ${r.section_id} (${r.visitor_question}) comes after a later visitor question; order is what, trust, cost, book`); last = Math.max(last, ORDER[r.visitor_question]); }
  }
}
mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, JSON.stringify({ src, rows, problems, at: new Date().toISOString() }, null, 2) + '\n');
if (problems.length) { console.log('CONTENT CHECK FAIL\n- ' + problems.join('\n- ')); process.exit(1); }
console.log(`content check ok (${rows.filter(r => r.status === 'found').length} found, ${rows.filter(r => r.status !== 'found').length} not applicable)`);
