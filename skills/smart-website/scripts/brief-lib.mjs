// Shared by check-brief.mjs and check-content.mjs: claim extraction and matching. No side effects on import.
import { existsSync, readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
export const jr = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
export const norm = t => String(t).toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/(\d),(\d{3})/g, '$1$2').replace(/\s+/g, ' ').trim();
const stem = w => w.replace(/(ies)$/, 'y').replace(/(es|s)$/, '');
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const day3 = w => DAYS.find(d => w.toLowerCase().startsWith(d));
const t24 = (h, m, ap) => { let x = Number(h); if (ap === 'pm' && x < 12) x += 12; if (ap === 'am' && x === 12) x = 0; return x + (m ? Number(m) / 60 : 0); };
// A health or regulated trade (SCOPE.md: "Trade: ..." or "Regulated trade: ...") loads the health wording; every other trade gets only the general words plus its own docs/claims-vocab.json.
export const isHealthTrade = () => { try { const sc = readFileSync('SCOPE.md', 'utf8'); return /(regulated trade|trade)\s*:[^\n]*(health|clinic|chiropract|physio|dental|dentist|medical|doctor|therap|nurs|pharma|optic|regulated)/i.test(sc) || /regulated trade\s*:\s*yes/i.test(sc); } catch { return false; } };
const vocab = () => { const rd = f => jr(join(HERE, f)) || jr(join(HERE, '..', 'references', f)) || {}; const base = isHealthTrade() ? Object.fromEntries([...new Set([...Object.keys(rd('claims-vocab.json')), ...Object.keys(rd('claims-vocab-health.json'))])].map(k => [k, [...(rd('claims-vocab.json')[k] || []), ...(rd('claims-vocab-health.json')[k] || [])]])) : rd('claims-vocab.json'); const mine = jr('docs/claims-vocab.json') || {}; const o = {}; for (const k of new Set([...Object.keys(base), ...Object.keys(mine)])) o[k] = [...(base[k] || []), ...(mine[k] || [])]; return o; };
const V = vocab();
const DAY_RE = '(mon|tue|wed|thu|fri|sat|sun)[a-z]*\\.?';
const TIME_RE = '(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm)?';
// Each extractor returns [{ kind, text, key }]. Two claims are the same when same(kind, a, b) says so.
export function extract(raw) {
  const t = norm(raw); const out = [];
  // hours: "mon-sat 9am-5pm", "saturday 9-1", "sunday: closed"
  for (const m of t.matchAll(new RegExp(`\\b${DAY_RE}\\s*(?:-|to|until|through)?\\s*(?:${DAY_RE})?[:,]?\\s*(?:from\\s*)?${TIME_RE}\\s*(?:-|to|until)\\s*${TIME_RE}`, 'g'))) {
    const a = day3(m[1]), b = m[2] ? day3(m[2]) : null; if (!a) continue;
    const days = new Set(); if (b) { let i = DAYS.indexOf(a); const j = DAYS.indexOf(b); for (let k = 0; k < 8; k++) { days.add(DAYS[i % 7]); if (i % 7 === j) break; i++; } } else days.add(a);
    const sAp = m[5] || (m[8] === 'pm' && (Number(m[3]) >= 8 || Number(m[3]) > Number(m[6])) && Number(m[3]) < 12 ? 'am' : m[8]); const s = t24(m[3], m[4], sAp), e = t24(m[6], m[7], m[8]);
    out.push({ kind: 'hours', text: m[0], key: { days: [...days], times: `${s}-${e}` } });
  }
  for (const m of t.matchAll(new RegExp(`\\b(?:open|opens|hours?)\\b[^.\\n]{0,24}?\\b${DAY_RE}s?\\b`, 'g'))) { const d = day3(m[1]); if (d && !/closed/.test(m[0])) out.push({ kind: 'open-day', text: m[0], key: d }); }
  for (const m of t.matchAll(new RegExp(`\\b${DAY_RE}s?\\b[^.\\n,;0-9]{0,12}\\bclosed\\b`, 'g'))) { const d = day3(m[1]); if (d) out.push({ kind: 'closed-day', text: m[0], key: d }); }
  for (const m of t.matchAll(new RegExp(`\\bclosed\\b[^.\\n,;0-9]{0,12}\\b${DAY_RE}s?(?:\\s*(?:and|&|,|/|to|-)\\s*${DAY_RE}s?)?\\b`, 'g'))) {
    const d1 = day3(m[1]); if (d1) out.push({ kind: 'closed-day', text: m[0], key: d1 });
    const d2 = m[2] ? day3(m[2]) : null; if (d2) out.push({ kind: 'closed-day', text: m[0], key: d2 });
  }
  for (const m of t.matchAll(/(?:\b(?:aed|usd|dhs?|dirhams?|eur|gbp)\s*(\d[\d.]*)|[$\u20ac\u00a3]\s*(\d[\d.]*)|(\d[\d.]*)\s*(?:aed|dhs?|dirhams?|usd|eur|gbp)\b)/g)) out.push({ kind: 'price', text: m[0], key: String(m[1] || m[2] || m[3]).replace(/\.$/, '') });
  for (const m of t.matchAll(/\b(\d{1,3})(?:\s*(?:-|to)\s*(\d{1,3}))?[\s-]*(min(?:ute)?s?|hours?|hrs?)\b/g)) out.push({ kind: 'duration', text: m[0], key: `${m[1]}${m[2] ? '-' + m[2] : ''}${/^h/.test(m[3]) ? 'h' : 'm'}` });
  for (const m of t.matchAll(/\b(\d{1,2})\+?[\s-]*years?\b/g)) out.push({ kind: 'years', text: m[0], key: m[1] });
  for (const m of t.matchAll(/\b(?:since|established(?: in)?|founded(?: in)?|graduated(?: in)?|in)\s+((?:19|20)\d\d)\b/g)) out.push({ kind: 'year', text: m[0], key: m[1] });
  for (const m of t.matchAll(isHealthTrade() ? /\b(d\.c\.|dc|dacs|dacbsp|phd|dpt|bsc|msc|mchiro|dipsmed|board[- ]certified|licensed|licenced|certified|registered|accredited|fellow(?:ship)?|doctor of chiropractic|master'?s|bachelor'?s|diploma|residency)\b/g : /\b(phd|bsc|msc|mba|board[- ]certified|licensed|licenced|certified|registered|accredited|fellow(?:ship)?|master'?s|bachelor'?s|diploma|apprenticeship|journeyman|gas safe|nicet)\b/g)) out.push({ kind: 'credential', text: m[0], key: m[1].replace(/\./g, '') });
  for (const k of ['conditions', 'services', 'sports']) for (const w of V[k] || []) { const re = new RegExp(`\\b${w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?\\b`); if (re.test(t)) out.push({ kind: k === 'sports' ? 'sport' : k === 'conditions' ? 'condition' : 'service', text: w, key: w.toLowerCase() }); }
  { const noMapUrl = t.replace(/https?:\/\/(?:www\.)?(?:google\.[a-z]{2,}(?:\.[a-z]{2,})?\/maps|maps\.google\.[a-z]{2,}(?:\.[a-z]{2,})?|maps\.app|goo\.gl\/maps)\S*/gi, ' '); for (const m of noMapUrl.matchAll(/(?:\+|00)?\d[\d\s().-]{6,}\d/g)) { const d = m[0].replace(/\D/g, ''); if (d.length >= 8 && d.length <= 15 && !/^(19|20)\d\d/.test(d)) out.push({ kind: 'phone', text: m[0].trim(), key: d.slice(-8) }); } }
  { const streetRe = ['street', 'st\\.', 'road', 'rd\\.', 'tower', 'building', 'suite', 'plaza', 'avenue', 'ave\\.', 'boulevard'].join('|'); const tLines = String(raw).replace(/\r\n/g, '\n').split('\n').map(l => norm(l.replace(/(?:https?:\/\/|www\.)\S+/gi, ' '))).join('\n'); for (const m of tLines.matchAll(new RegExp(`[^.\\n]{0,40}\\b(${streetRe})\\b[^.\\n]{0,40}`, 'g'))) { const toks = m[0].split(/[^a-z0-9]+/).filter(x => x.length > 2); if (toks.length >= 3) out.push({ kind: 'address', text: m[0].trim(), key: toks }); } }
  for (const w of V.places || []) { const clean = String(w).trim(); if (!clean) continue; const re = new RegExp(`\\b${clean.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`); if (re.test(t)) out.push({ kind: 'place', text: clean, key: clean.toLowerCase() }); }
  for (const m of t.matchAll(/(?:instagram|facebook|tiktok|linkedin|youtube|twitter|x)\.com\/(@?[\w.-]+)/g)) out.push({ kind: 'social', text: m[0], key: m[1].replace(/^@/, '').replace(/\/$/, '') });
  const payRe = isHealthTrade() ? /\b(visa|mastercard|master card|amex|american express|apple pay|google pay|samsung pay|cash|cheque|bank transfer|insurance|tabby|tamara|instal+ments?|card payments?)\b/g : /\b(visa|mastercard|master card|amex|american express|apple pay|google pay|samsung pay|cash|cheque|bank transfer|tabby|tamara|instal+ments?|card payments?)\b/g;
  for (const m of t.matchAll(payRe)) out.push({ kind: 'payment', text: m[0], key: m[1] });
  for (const m of t.matchAll(/\b(cured?|cures|guarantee[ds]?|permanent(?:ly)? (?:relief|fix|cure)|100% (?:success|satisf\w+)|eliminates? (?:your )?pain|miracle|heals? (?:your|the)|pain[- ]free forever)\b/g)) out.push({ kind: 'outcome', text: m[0], key: m[1] });
  for (const m of t.matchAll(/(?:^|[^\w#])(#1|best|number one|leading|top[- ]rated|premier|most (?:experienced|trusted|advanced|qualified)|world[- ]class|unmatched|unrivall?ed|finest|only (?:[a-z-]+ )?(?:clinic|chiropractor|doctor|dentist|salon|restaurant|company|firm|studio|shop|business|team|plumber|electrician))\b/g)) out.push({ kind: 'superlative', text: m[1], key: m[1] });
  return out;
}
export function same(a, b) {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'hours') return a.key.days.every(d => b.key.days.includes(d)) && a.key.times === b.key.times;
  if (a.kind === 'address') { const set = new Set(b.key); return a.key.filter(x => set.has(x)).length / a.key.length >= 0.6; }
  if (a.kind === 'condition' || a.kind === 'service' || a.kind === 'sport') return stem(a.key) === stem(b.key);
  return String(a.key) === String(b.key);
}
export const walk = (d, re, o = []) => { if (!existsSync(d)) return o; for (const f of readdirSync(d)) { if (f === 'node_modules' || f.startsWith('.')) continue; const p = join(d, f); statSync(p).isDirectory() ? walk(p, re, o) : re.test(p) && o.push(p); } return o; };
const KEEP_URL_RE = /(?:instagram|facebook|tiktok|linkedin|youtube|twitter|x)\.com|google\.[a-z]{2,}(?:\.[a-z]{2,})?\/maps|maps\.google\.[a-z]{2,}(?:\.[a-z]{2,})?|maps\.app|goo\.gl\/maps|wa\.me/i;
const flatJson = (o, acc = []) => { if (typeof o === 'string') { if (!/^(https?:|\/|#|[\w-]+\.(png|jpe?g|webp|svg|avif)$)/i.test(o.trim()) || KEEP_URL_RE.test(o)) acc.push(o); } else if (Array.isArray(o)) o.forEach(x => flatJson(x, acc)); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (/^(slug|id|component|variant|source|mobile|href|src|image|icon|file|class|layout)$/i.test(k)) { if (/^href$/i.test(k) && typeof v === 'string' && (/(tel:|\.com\/)/i.test(v) || KEEP_URL_RE.test(v))) acc.push(v.replace('tel:', '')); continue; } flatJson(v, acc); } return acc; };
const pageText = f => { const h = readFileSync(f, 'utf8'); const links = [...h.matchAll(/href=["']([^"']+)["']/g)].map(m => m[1].replace(/^tel:/, '')).join('\n'); return h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, '\n').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&') + '\n' + links; };
export function sourceTexts(src) {
  if (src === 'dist') { const d = (((existsSync('AGENTS.md') ? readFileSync('AGENTS.md', 'utf8') : '').match(/^\s*(?:[-*]\s+)?(?:\*\*)?Build output(?:\*\*)?:\s*(?:\*\*)?\s*`?([\w./-]+)/im) || [])[1]) || (existsSync('dist') ? 'dist' : 'out'); return walk(d.replace(/\/$/, ''), /\.html$/).map(f => ({ file: f, text: pageText(f) })); }
  if (src && src !== 'content') return walk(src.replace(/\/$/, ''), /\.html$/).map(f => ({ file: f, text: pageText(f) }));
  return walk('content', /\.json$/).map(f => { const j = jr(f); return { file: f, text: j ? flatJson(j).join('\n') : '' }; });
}
