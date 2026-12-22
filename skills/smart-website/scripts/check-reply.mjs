#!/usr/bin/env node
// The one-question rule. Hadi hates reading reports: every question is ONE button card, never a list of questions, a numbered list, a table of
// options or a long message before the card. This checks a drafted reply (file or stdin) and the command files themselves.
//   node check-reply.mjs <file>                 or:  echo "text" | node check-reply.mjs
//   node check-reply.mjs --lint-commands <dir>  every command file has the card rules and no question list
// Fails on: more than one question mark; a list of questions; a table in a reply that asks something; a reply with a question and over 60 words.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
export function replyProblems(text) {
  const bad = []; const t = text.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`]*`/g, ' '); const q = (t.match(/\?/g) || []).length;
  if (q > 1) bad.push(`${q} question marks: ask ONE question per card, one card at a time`);
  const lq = t.split('\n').filter(l => /^\s*(\d+[.)]|[-*\u2022])\s+.*\?\s*$/.test(l)); if (lq.length) bad.push(`a list of questions (${lq.length} lines): turn each into its own card and ask them one by one`);
  if (q >= 1 && /^\s*\|.*\|\s*$/m.test(t)) bad.push('a table in a reply that asks a question: options go on the card, not in a table');
  if (q >= 1 && t.split(/\s+/).filter(Boolean).length > 60) bad.push('a long message before the card: put the one question on the card with a one-line consequence per option');
  return bad;
}
const a = process.argv.slice(2);
const isMain = (process.argv[1] || '').endsWith('check-reply.mjs');
if (isMain && a[0] === '--lint-commands') {
  const dir = a[1] || 'commands'; const bad = [];
  for (const f of existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.md')) : []) {
    const t = readFileSync(join(dir, f), 'utf8'); const sec = (t.match(/## Questions[\s\S]*?(?=\n## |$)/) || [''])[0];
    if (!/## Questions/.test(t)) bad.push(`${f}: no "## Questions" section`);
    if (/moved from|notes below win|win over the moved|0\.5\.1/i.test(t)) bad.push(`${f}: still has legacy "moved from 0.5.1" wording; one procedure per command`);
    if (!/ONE button card/.test(t)) bad.push(`${f}: missing the card rule ("Every question is ONE button card")`);
    for (const l of sec.split('\n')) if ((l.match(/\?/g) || []).length > 1) bad.push(`${f}: a questions line holds more than one question: ${l.slice(0, 70)}`);
  }
  if (bad.length) { console.log('COMMAND LINT FAIL\n- ' + bad.join('\n- ')); process.exit(1); } console.log('command lint ok'); process.exit(0);
}
if (isMain) { const text = a[0] ? readFileSync(a[0], 'utf8') : readFileSync(0, 'utf8'); const p = replyProblems(text);
if (p.length) { console.log('REPLY FAILS the one-question rule\n- ' + p.join('\n- ')); process.exit(1); } console.log('reply ok'); }
