#!/usr/bin/env node
// Cards: every question to Hadi is ONE button card. This script records the card and its answer so a gate can prove the question was asked
// and answered, and refuses a card that breaks the card rules (one question, 2 to 4 options, my pick first and marked, a consequence line each).
//   node cards.mjs record --id <id> --question "<one question?>" --options "Label :: consequence | Label :: consequence" --answer "<label>" [--quote "<his words>"]
//   node cards.mjs fallback --runner codex|claude [--quote "<his words>"]     the ONE Gemini-fallback decision of :setup (needs card id gemini-fallback)
//   node cards.mjs decision --cmd typeset --decision apply|skip|change --card <id>   one decision per :pass proposal (needs the card file)
//   node cards.mjs check-pass                                                 gate helper: all nine pass commands have a decision and a card
//   node cards.mjs assumption --text "<fact>" --card <id>                     a fact the client brief does not hold, approved by card
// Cards live in private/cards/<id>.json. Hadi approves pictures only; a card may show a picture, never a file.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { PASS_ORDER } from './registry.mjs';
const [cmd, ...rest] = process.argv.slice(2);
const flag = (n, d) => { const i = rest.indexOf(n); return i > -1 && rest[i + 1] !== undefined && !String(rest[i + 1]).startsWith('--') ? rest[i + 1] : d; };
const jr = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
const wj = (f, o) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(o, null, 2) + '\n'); };
const die = m => { console.log('REFUSED: ' + m); process.exit(1); };
if (cmd === 'record') {
  const id = flag('--id'), q = flag('--question', ''), opts = (flag('--options', '') || '').split('|').map(s => s.trim()).filter(Boolean), ans = flag('--answer');
  if (!id || !q) die('--id and --question are required');
  if ((q.match(/\?/g) || []).length !== 1) die('a card asks ONE question: exactly one question mark (got ' + (q.match(/\?/g) || []).length + ')');
  if (opts.length < 2 || opts.length > 4) die('a card has 2 to 4 options (got ' + opts.length + ')');
  if (!/\(recommended\)/i.test(opts[0])) die('my pick goes first and is marked "(recommended)"');
  if (opts.some(o => !/::\s*\S/.test(o))) die('every option needs one line of consequence: "Label :: what happens"');
  if (ans) { const labels = opts.map(o => o.split('::')[0].replace(/\(recommended\)/i, '').trim().toLowerCase()); if (!labels.includes(ans.trim().toLowerCase().replace(/\(recommended\)/i, '').trim())) die(`answer "${ans}" is not one of the options (${labels.join(', ')})`); }
  wj(`private/cards/${id}.json`, { id, question: q, options: opts, answer: ans || null, quote: flag('--quote') || undefined, at: new Date().toISOString() });
  console.log(`card ${id} recorded${ans ? ', answer: ' + ans : ' (no answer yet)'}`);
} else if (cmd === 'fallback') {
  const runner = flag('--runner'); const tools = jr('private/tools.json'); const c = jr('private/cards/gemini-fallback.json');
  if (!['codex', 'claude'].includes(runner)) die('--runner must be codex or claude');
  if (!tools) die('run check-tools.mjs first (phase 0)');
  if (!c || !c.answer || /^wait/i.test(c.answer)) die('record the card first: cards.mjs record --id gemini-fallback ... with the button Hadi picked. "Wait" keeps :setup open. Hadi is asked ONCE, in :setup');
  const g = tools.seats && tools.seats.gemini; if (g && (g.status === 'ok' || (!g.status && g.ok))) die('Gemini is ok, no fallback is needed');
  const cx = tools.seats && tools.seats.codex && tools.seats.codex.ok;
  if (runner === 'claude' && cx && !/claude/i.test(c.answer)) die('the chain is Gemini, then Codex, then Claude. Codex is ok here, so the fallback is codex unless Hadi picked Claude on the card');
  if (runner === 'codex' && !cx) die('Codex is not ok on this PC, so the fallback is claude');
  if (runner === 'codex' && /claude/i.test(c.answer)) die('Hadi picked Claude on the card; record --runner claude');
  wj('private/fallback.json', { runner, gemini: (g && g.status) || 'missing', reason: g && g.reason, card: 'gemini-fallback', quote: flag('--quote') || c.quote, at: new Date().toISOString() });
  console.log('fallback recorded: ' + runner + ' runs the Impeccable commands');
} else if (cmd === 'decision') {
  const c = flag('--cmd'), d = flag('--decision'), card = flag('--card');
  if (!PASS_ORDER.includes(c)) die(`--cmd must be one of ${PASS_ORDER.join(', ')}`);
  if (!['apply', 'skip', 'change'].includes(d)) die('--decision must be apply, skip or change');
  const cf = jr(`private/cards/${card}.json`); if (!cf || !cf.answer) die(`no answered card private/cards/${card}.json. Ask the card, record it, then log the decision`);
  const f = 'private/pass/decisions.json'; const o = jr(f) || {}; o[c] = { decision: d, card, at: new Date().toISOString() }; wj(f, o); console.log(`pass decision: ${c} = ${d}`);
} else if (cmd === 'check-pass') {
  const o = jr('private/pass/decisions.json') || {}; const bad = [];
  for (const c of PASS_ORDER) {
    if (!o[c]) { bad.push(`no decision for ${c} (one card per proposal: apply, skip or change)`); continue; }
    if (!jr(`private/cards/${o[c].card}.json`)) bad.push(`${c}: card ${o[c].card} is missing`);
    if (!existsSync(`private/pass/${c}.patch`)) bad.push(`${c}: private/pass/${c}.patch is missing`);
  }
  if (bad.length) { console.log('PASS DECISIONS FAIL\n- ' + bad.join('\n- ')); process.exit(1); }
  wj('private/pass/decisions-check.json', { ok: true, decisions: Object.fromEntries(PASS_ORDER.map(c => [c, o[c].decision])), at: new Date().toISOString() });
  console.log('pass decisions ok: ' + PASS_ORDER.map(c => `${c}=${o[c].decision}`).join(', '));
} else if (cmd === 'assumption') {
  const t = flag('--text'), card = flag('--card'); const cf = jr(`private/cards/${card}.json`);
  if (!t || !cf || !cf.answer || /^(no|leave)/i.test(cf.answer)) die('needs --text and an answered card that approves it');
  const f = 'docs/approved-assumptions.json'; const a = jr(f) || []; a.push({ text: t, card, at: new Date().toISOString() }); wj(f, a); console.log('assumption approved and listed for the handoff');
} else { console.log('usage: cards.mjs record|fallback|decision|check-pass|assumption (see the top of the file)'); process.exit(2); }
