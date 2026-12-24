#!/usr/bin/env node
// The client brief check. Why: on the Dr Ranen build the full onboarding form was pasted late, arrived cut off and was only checked at the
// very end; that check found wrong Saturday hours, a sport (padel) the doctor never named, made-up causes on condition cards and missing
// career history. The client's own words live in docs/CLIENT-BRIEF.md (verbatim, never summarised). This script has three jobs.
//
//   --form                      phase 2: is the saved brief complete? Prints the last line received, finds a cut-off ending, a form question
//                               with no answer, and a brief.md fact with no source tag. Needs the card "brief-end" answered yes.
//   --src content|dist --stage mock|prepass|clarify|handoff
//                               pulls every checkable claim (hours, prices, durations, years, credentials, services, conditions, sports,
//                               phone, address, social links, payment methods, outcome promises, superlatives) from the content JSON or the
//                               built pages and matches each to CLIENT-BRIEF.md or an approved assumption. Unmatched claims fail.
//   --coverage --src ...        the opposite: every fact the client gave that a visitor needs must be on the site, or be listed in
//                               docs/left-out.json with a reason.
//   --out <file>                where the JSON report goes (the receipt hashes it).
// It is a net, not a judge: it finds claims the client never made. The agent still reads the copy. A match means "the brief says it", not "it is true".
import { existsSync, readFileSync, writeFileSync, statSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { extract, same, sourceTexts, norm, jr, isHealthTrade } from './brief-lib.mjs';
const has = n => process.argv.includes(n);
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : d; };
const BRIEF = arg('--brief', 'docs/CLIENT-BRIEF.md');
const stripBriefQs = raw => String(raw).replace(/\r\n/g, '\n').split('\n').filter(l => !/^\s*#{1,6}\s*Q\d*(?:[.:)]|\s+)/i.test(l) && !/^\s*\*\*Q\d*(?:[.:)]|\s+).*?\*\*\s*$/i.test(l)).join('\n');
const briefClaims = () => { const b = existsSync(BRIEF) ? stripBriefQs(readFileSync(BRIEF, 'utf8')) : ''; const as = (jr('docs/approved-assumptions.json') || []).map(a => a.text).join('\n'); return { text: norm(b), claims: extract(b + '\n' + as), assumptions: norm(as) }; };

if (has('--form')) {
  const problems = []; const rep = { stage: 'form' }; const out = arg('--out', 'private/brief-form.json');
  if (!existsSync(BRIEF)) problems.push(`${BRIEF} is missing. Save the client's own words, word for word, before anything else (never summarised, never reworded)`);
  else {
    const raw = readFileSync(BRIEF, 'utf8').replace(/\r\n/g, '\n'); const lines = raw.split('\n'); const last = [...lines].reverse().find(l => l.trim()) || '';
    rep.lastLine = last.trim(); rep.lines = lines.length; console.log(`Last line received: "${rep.lastLine.slice(0, 160)}"`);
    if (raw.trim().length < 200) problems.push('CLIENT-BRIEF.md is under 200 characters; the form is not saved');
    if ((!/[.!?)"'\u201d\u2019\]:]\s*$/.test(rep.lastLine) && !/not answered\s*$/i.test(rep.lastLine)) || /[,;-]\s*$/.test(rep.lastLine)) problems.push(`the last line looks cut off mid-sentence ("${rep.lastLine.slice(-60)}"). A long paste can arrive short`);
    // every form question has an answer or an explicit "Not answered"
    const qs = []; lines.forEach((l, i) => { const m = l.match(/^#{2,4}\s*Q\d*[.:)]?\s*(.+)$/i) || l.match(/^\*\*Q\d*[.:)]?\s*(.+?)\*\*\s*$/i); if (m) qs.push({ q: m[1], i }); });
    rep.questions = qs.length; if (!qs.length) problems.push('no form questions found: write each question as a heading "### Q: <the question>" followed by the client\'s answer, or "Not answered"');
    qs.forEach((x, n) => { const end = n + 1 < qs.length ? qs[n + 1].i : lines.length; const body = lines.slice(x.i + 1, end).join(' ').replace(/\s+/g, ' ').trim(); if (!body) problems.push(`form question "${x.q.slice(0, 70)}" has no answer and no explicit "Not answered"`); });
    // brief.md: every fact tagged
    if (existsSync('brief.md')) {
      const bl = readFileSync('brief.md', 'utf8').replace(/\r\n/g, '\n').split('\n'); rep.assumed = []; let sec = '';
      bl.forEach((l, i) => { const h = l.match(/^#{1,4}\s*(.+)$/); if (h) sec = h[1].toLowerCase(); const m = l.match(/^\s*[-*]\s+(.{12,})$/); if (!m) return;
        const tag = l.match(/\[src:\s*L(\d+)(?:\s*-\s*L?(\d+))?\]/i);
        if (/\[ASSUMED\]/i.test(l)) { rep.assumed.push(m[1].replace(/\[ASSUMED\]/i, '').trim()); return; }
        if (!tag) { problems.push(`brief.md line ${i + 1} has no source tag: add [src: L<line of CLIENT-BRIEF.md>] or [ASSUMED]: "${m[1].slice(0, 60)}"`); return; }
        const a = Number(tag[1]), b = Number(tag[2] || tag[1]); if (a < 1 || b > lines.length || b < a) { problems.push(`brief.md line ${i + 1}: [src] points outside CLIENT-BRIEF.md (${lines.length} lines)`); return; }
        const cited = norm(lines.slice(a - 1, b).join(' ')); const toks = norm(m[1].replace(/\[src:[^\]]*\]/i, '')).split(/[^a-z0-9]+/).filter(x => x.length >= 4 || /^\d+$/.test(x));
        if (toks.length && !toks.some(x => cited.includes(x))) problems.push(`brief.md line ${i + 1}: the cited lines L${a}-L${b} share no word or number with the fact: "${m[1].slice(0, 60)}"`); });
    } else problems.push('brief.md is missing (the working summary; every fact carries [src: L<n>] or [ASSUMED])');
    const card = jr('private/cards/brief-end.json');
    if (!card || !card.answer) problems.push('ask ONE card: "Is this the end of the form?" (yes / no, more coming), then record it: node scripts/cards.mjs record --id brief-end ...');
    else if (/^no/i.test(card.answer)) problems.push('Hadi said more of the form is coming. Save it to CLIENT-BRIEF.md, then ask the card again');
    else if (new Date(card.at) < statSync(BRIEF).mtime) problems.push('CLIENT-BRIEF.md changed after the "end of the form" card was answered; ask the card again');
  }
  mkdirSync(dirname(out), { recursive: true }); rep.problems = problems; writeFileSync(out, JSON.stringify(rep, null, 2) + '\n');
  if (problems.length) { console.log('BRIEF FORM CHECK FAIL\n- ' + problems.join('\n- ')); process.exit(1); }
  console.log(`brief form ok (${rep.questions} questions, ${(rep.assumed || []).length} ASSUMED fact(s) listed for the handoff)`); process.exit(0);
}

const src = arg('--src', 'content'); const stage = arg('--stage', 'check'); const out = arg('--out', `private/brief-check-${stage}.json`);
if (!existsSync(BRIEF)) { console.log(`BRIEF CHECK FAIL\n- ${BRIEF} is missing, so no claim can be matched`); process.exit(1); }
const bc = briefClaims(); const srcs = sourceTexts(src);
if (!srcs.length) { console.log(`BRIEF CHECK FAIL\n- no pages found in ${src} to check`); process.exit(1); }
const site = srcs.flatMap(s => extract(s.text).map(c => ({ ...c, file: s.file })));
const problems = [];
if (has('--coverage')) {
  const left = (jr('docs/left-out.json') || []).map(x => norm(x.text || '')); const skip = new Set(['outcome', 'superlative', 'open-day', 'closed-day']);
  const seen = new Set();
  for (const c of bc.claims) { if (skip.has(c.kind) || c.kind === 'year' || c.kind === 'duration' && false) continue; const id = c.kind + JSON.stringify(c.key); if (seen.has(id)) continue; seen.add(id);
    if (site.some(s => same(c, s)) || left.some(l => l && norm(c.text).includes(l) || l.includes(norm(c.text)))) continue;
    problems.push(`the client gave ${c.kind} "${c.text.slice(0, 60)}" but no page shows it. Show it, or add it to docs/left-out.json with a reason`); }
} else {
  const free = new Set(['outcome']);
  for (const c of site) {
    if (c.kind === 'outcome') {
      const allowed = (!isHealthTrade() && /^guarantee[ds]?$/i.test(c.text) && /\bguarantee[ds]?\b/i.test(bc.text)) || bc.assumptions.includes(norm(c.text));
      if (!allowed) problems.push(`${c.file}: outcome promise "${c.text}". Regulated trades never promise results (references/regulated-trades.md); on other trades a guarantee must appear in CLIENT-BRIEF.md or an approved assumption`);
      continue;
    }
    if (c.kind === 'superlative') { if (!bc.text.includes(norm(c.text)) && !bc.assumptions.includes(norm(c.text))) problems.push(`${c.file}: unearned superlative "${c.text}" (the client never said it)`); continue; }
    if (c.kind === 'open-day') { if (bc.claims.some(b => (b.kind === 'open-day' && b.key === c.key) || (b.kind === 'hours' && b.key.days.includes(c.key))) || bc.assumptions.includes(norm(c.text))) continue; problems.push(`${c.file}: "${c.text}" (the brief does not say the business is open on ${c.key})`); continue; }
    if (c.kind === 'closed-day') { if (bc.claims.some(b => (b.kind === 'closed-day' && b.key === c.key))) continue; if (bc.claims.some(b => b.kind === 'hours' && b.key.days.includes(c.key))) { problems.push(`${c.file}: "${c.text}" but the brief gives opening hours for ${c.key}`); continue; } problems.push(`${c.file}: "${c.text}" (the brief never says ${c.key} is closed)`); continue; }
    if (bc.claims.some(b => same(c, b)) || bc.assumptions.includes(norm(c.text))) continue;
    problems.push(`${c.file}: ${c.kind} "${(Array.isArray(c.key) ? c.text : c.text).slice(0, 80)}" is not in CLIENT-BRIEF.md and is not an approved assumption`);
  }
}
const uniq = [...new Set(problems)]; mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ stage, src, mode: has('--coverage') ? 'coverage' : 'claims', claims: site.length, unmatched: uniq, at: new Date().toISOString() }, null, 2) + '\n');
if (uniq.length) { console.log(`BRIEF CHECK FAIL (${stage}${has('--coverage') ? ', coverage' : ''}): ${uniq.length} unmatched. Fix the copy, or ask ONE card for an assumption (node scripts/cards.mjs assumption)\n- ` + uniq.slice(0, 25).join('\n- ')); process.exit(1); }
console.log(`brief check ok (${stage}): ${site.length} claims checked against ${BRIEF}`);
