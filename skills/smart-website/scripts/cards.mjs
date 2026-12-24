#!/usr/bin/env node
// Cards: every question to Hadi is ONE button card. This script records the card and its answer so a gate can prove the question was asked
// and answered, and refuses a card that breaks the card rules (one question, 2 to 4 options, my pick first and marked, a consequence line each).
//   node cards.mjs record --id <id> --question "<one question?>" --options "Label :: consequence | Label :: consequence" [--cmd <passcmd>] [--answer "<label>"] [--quote "<his words>"]
//   node cards.mjs fallback --runner codex|claude [--quote "<his words>"]     the ONE Gemini-fallback decision of :setup (needs card id gemini-fallback)
//   node cards.mjs apply --cmd <name>   applies an approved :pass patch and records the file hashes (the gate accepts those as a recorded writer)
//   node cards.mjs look --archetype <id> --card <id> [--accent-hue <hex|deg|name>] [--radius <0|small|large|pill|px>] [--hero-shape <shape>] [--neutral-temp <temp>] [--display-class <class>] [--same-family --same-family-card <id> --same-family-reason "<why>" --quote "<his words>"]
//   node cards.mjs same-family --card <id> --reason "<why>" [--quote "<his words>"]  records Hadi's sibling-site waiver on private/LOOK.json
//   node cards.mjs decision --cmd typeset --decision apply|skip|change --card <id>   one decision per :pass proposal (needs the card bound to the current passSig)
//   node cards.mjs check-pass                                                 gate helper: all nine pass commands have a decision and a card
//   node cards.mjs assumption --text "<fact>" --card <id>                     a fact the client brief does not hold, approved by card
// Cards live in private/cards/<id>.json. Hadi approves pictures only; a card may show a picture, never a file.
import { existsSync, readFileSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { PASS_ORDER } from './registry.mjs';
import { loadLooks, hueFromInput, normalizeRadiusStep } from './surface-lib.mjs';
// A card and its decision belong to ONE patch and its pictures: a re-run that produces a different patch or pictures needs a new card and answer.
const passSig = c => { const h = createHash('sha256'); for (const f of [`private/pass/${c}.patch`, `private/pass/${c}-before.png`, `private/pass/${c}-after.png`, `private/pass/${c}-before-390.png`, `private/pass/${c}-after-390.png`]) h.update(f.split('/').pop().replace(c, '') + ':' + (existsSync(f) ? createHash('sha256').update(readFileSync(f)).digest('hex') : 'none') + ';'); return h.digest('hex'); };
const [cmd, ...rest] = process.argv.slice(2);
const flag = (n, d) => { const i = rest.indexOf(n); return i > -1 && rest[i + 1] !== undefined && !String(rest[i + 1]).startsWith('--') ? rest[i + 1] : d; };
const jr = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
const wj = (f, o) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(o, null, 2) + '\n'); };
const die = m => { console.log('REFUSED: ' + m); process.exit(1); };
const answerMeaning = a => { const w = String(a || '').trim().toLowerCase().replace(/^[^a-z]+/, ''); return /^(apply|yes|approve)/.test(w) ? 'apply' : /^(skip|leave|no\b|don.?t|keep)/.test(w) ? 'skip' : /^(change|adjust|different|redo)/.test(w) ? 'change' : ''; };
if (cmd === 'record') {
  const id = flag('--id'), q = flag('--question', ''), opts = (flag('--options', '') || '').split('|').map(s => s.trim()).filter(Boolean), ans = flag('--answer'), passCmd = flag('--cmd');
  if (!id || !q) die('--id and --question are required');
  if ((q.match(/\?/g) || []).length !== 1) die('a card asks ONE question: exactly one question mark (got ' + (q.match(/\?/g) || []).length + ')');
  if (opts.length < 2 || opts.length > 4) die('a card has 2 to 4 options (got ' + opts.length + ')');
  if (!/\(recommended\)/i.test(opts[0])) die('my pick goes first and is marked "(recommended)"');
  if (opts.some(o => !/::\s*\S/.test(o))) die('every option needs one line of consequence: "Label :: what happens"');
  if (ans) { const labels = opts.map(o => o.split('::')[0].replace(/\(recommended\)/i, '').trim().toLowerCase()); if (!labels.includes(ans.trim().toLowerCase().replace(/\(recommended\)/i, '').trim())) die(`answer "${ans}" is not one of the options (${labels.join(', ')})`); }
  { const pv = jr(`private/cards/${id}.json`);
    if (pv && pv.answer && (pv.cmd || passCmd)) { const same = pv.question === q && JSON.stringify(pv.options) === JSON.stringify(opts) && pv.answer === ans && (pv.cmd || undefined) === (passCmd || undefined); if (!same) die(`card ${id} is already answered; an answered card is never re-bound or rewritten (use a new card id for a new question, answer or patch)`); }
    else if (pv && pv.cmd && !passCmd) die(`card ${id} was shown for the ${pv.cmd} patch; its --cmd binding cannot be dropped`); }
  let sig;
  if (passCmd) {
    if (!PASS_ORDER.includes(passCmd)) die(`--cmd must be one of ${PASS_ORDER.join(', ')}`);
    if (!existsSync(`private/pass/${passCmd}.patch`)) die(`no proposal patch private/pass/${passCmd}.patch yet; run run-impeccable.mjs before recording the card`);
    sig = passSig(passCmd);
    const prev = jr(`private/cards/${id}.json`);
    if (prev && prev.answer && (prev.passSig !== sig || prev.cmd !== passCmd)) die(`card ${id} is already answered for another ${prev.cmd || 'proposal'}/patch; an answered card is never re-bound. Use a new card id for this patch`);
    if (prev && !prev.answer && prev.passSig && prev.passSig !== sig) die(`card ${id} was shown for an older ${passCmd} patch or pictures; ask a new card for this patch`);
  }
  wj(`private/cards/${id}.json`, { id, question: q, options: opts, answer: ans || null, quote: flag('--quote') || undefined, ...(passCmd ? { cmd: passCmd, passSig: sig } : {}), at: new Date().toISOString() });
  console.log(`card ${id} recorded${passCmd ? ` (bound to ${passCmd} ${sig.slice(0, 12)})` : ''}${ans ? ', answer: ' + ans : ' (no answer yet)'}`);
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
  if (process.argv.includes('--auto')) {
    // A proposal whose before and after pictures, visible text, attributes and normalized CSS are identical changes nothing a visitor can see or interact with: no card, one log line.
    const m = jr(`private/pass/${c}.json`); if (!m) die(`private/pass/${c}.json is missing: run-impeccable.mjs makes it`);
    if (m.visible !== false) {
      const why = m.buildOk === false ? 'the patch does not build' : m.textChanged || m.touchesContent ? 'visible text or content words changed' : m.attrsChanged ? 'link/alt/aria/title attributes changed' : m.cssChanged ? 'CSS rules changed' : 'the pictures differ';
      die(`${c} is a visible change (${why}). Hadi decides it by card, not --auto`);
    }
    if (d !== 'apply') die('--auto is only for a proposal with no visible change, and it is applied');
    const f0 = 'private/pass/decisions.json'; const o0 = jr(f0) || {}; o0[c] = { decision: 'apply', auto: true, card: null, sig: passSig(c), at: new Date().toISOString() }; wj(f0, o0);
    appendFileSync('private/pass/auto-log.md', `- ${new Date().toISOString().slice(0, 10)} ${c}: no visible difference (pictures, text, attributes and normalized CSS identical), applied without a card\n`);
    console.log(`pass decision: ${c} = apply (auto: no visible difference, logged in private/pass/auto-log.md)`); process.exit(0);
  }
  const cf = jr(`private/cards/${card}.json`); if (!cf || !cf.answer) die(`no answered card private/cards/${card}.json. Ask the card, record it, then log the decision`);
  if (!cf.passSig) die(`card ${card} has no stored passSig: record :pass proposal cards with --cmd ${c} when the card is shown`);
  if (cf.cmd && cf.cmd !== c) die(`card ${card} was recorded for ${cf.cmd}, not ${c}`);
  const curSig = passSig(c);
  if (cf.passSig !== curSig) die(`card ${card} was shown for a different ${c} patch or pictures (card sig ${cf.passSig.slice(0, 12)}, current ${curSig.slice(0, 12)}); ask a new card for this patch`);
  const said = answerMeaning(cf.answer); if (said !== d) die(`card ${card} was answered "${cf.answer}" (${said || 'not clearly apply, skip or change'}), so the decision cannot be "${d}". Start the answer button with Apply, Skip or Change`);
  const f = 'private/pass/decisions.json'; const o = jr(f) || {};
  for (const [k, v] of Object.entries(o)) if (k !== c && v.card === card) die(`card ${card} already answered ${k}: one card per proposal`);
  o[c] = { decision: d, card, sig: curSig, at: new Date().toISOString() }; wj(f, o); console.log(`pass decision: ${c} = ${d}`);
} else if (cmd === 'check-pass') {
  const o = jr('private/pass/decisions.json') || {}; const bad = [];
  for (const c of PASS_ORDER) {
    if (!o[c]) { bad.push(`no decision for ${c} (one card per proposal: apply, skip or change)`); continue; }
    if (o[c].decision === 'change') { bad.push(`${c}: "change it" is not final; re-run with --reason, get a new card and record apply or skip`); continue; }
    const curSig = passSig(c);
    if (o[c].sig !== curSig) { bad.push(`${c}: the decision was given for a different patch or pictures than the ones on disk now; ask the card again for this patch`); continue; }
    if (o[c].auto) { const m = jr(`private/pass/${c}.json`); if (!m || m.visible !== false) bad.push(`${c}: logged as auto but private/pass/${c}.json does not say "no visible change"; it needs a card`); }
    else {
      const cf = jr(`private/cards/${o[c].card}.json`);
      if (!cf) bad.push(`${c}: card ${o[c].card} is missing`);
      else if (!cf.answer || answerMeaning(cf.answer) !== o[c].decision) bad.push(`${c}: card ${o[c].card} answer "${cf.answer || ''}" does not match the logged decision ${o[c].decision}`);
      else if (!cf.passSig || cf.passSig !== curSig || (cf.cmd && cf.cmd !== c)) bad.push(`${c}: card ${o[c].card} is not bound to the current ${c} patch and pictures`);
    }
    if (!existsSync(`private/pass/${c}.patch`)) bad.push(`${c}: private/pass/${c}.patch is missing`);
  }
  if (bad.length) { console.log('PASS DECISIONS FAIL\n- ' + bad.join('\n- ')); process.exit(1); }
  wj('private/pass/decisions-check.json', { ok: true, decisions: Object.fromEntries(PASS_ORDER.map(c => [c, o[c].decision])), at: new Date().toISOString() });
  console.log('pass decisions ok: ' + PASS_ORDER.map(c => `${c}=${o[c].decision}`).join(', '));
} else if (cmd === 'apply') {
  // Apply a :pass patch Hadi approved, and record the resulting file hashes so the gate knows who wrote them (a hand edit afterwards still fails).
  const c = flag('--cmd'); if (!PASS_ORDER.includes(c)) die(`--cmd must be one of ${PASS_ORDER.join(', ')}`);
  const dd = (jr('private/pass/decisions.json') || {})[c]; if (!dd || dd.decision !== 'apply') die(`no recorded decision "apply" for ${c} (cards.mjs decision first)`);
  if (dd.sig !== passSig(c)) die(`the ${c} patch or pictures changed since the decision; ask a new card`);
  if (!dd.auto) { const cf = jr(`private/cards/${dd.card}.json`); if (!cf || !cf.answer || answerMeaning(cf.answer) !== 'apply' || cf.passSig !== dd.sig) die(`card ${dd.card} does not authorise applying ${c}`); }
  const patch = `private/pass/${c}.patch`; if (!existsSync(patch)) die(`${patch} is missing`);
  const names = [...new Set([...readFileSync(patch, 'utf8').matchAll(/^\+\+\+ b\/(.+)$/gm)].map(m => m[1].trim()))];
  if (!readFileSync(patch, 'utf8').trim()) { console.log(`${c}: the proposal is empty (no change); nothing to apply`); process.exit(0); }
  const r = spawnSync('git', ['apply', patch], { encoding: 'utf8' }); if (r.status !== 0) die(`git apply failed: ${(r.stderr || r.stdout || '').trim().split('\n')[0]}`);
  const f = 'private/pass/applied.json'; const o = jr(f) || { applied: [] };
  o.applied.push({ cmd: c, card: dd.card || null, sig: dd.sig, at: new Date().toISOString(), files: names.filter(n => existsSync(n)).map(n => ({ path: n, sha256: createHash('sha256').update(readFileSync(n)).digest('hex') })) }); wj(f, o);
  console.log(`applied ${c}: ${names.length} file(s) recorded in private/pass/applied.json`);
} else if (cmd === 'look') {
  const archId = flag('--archetype'), cardId = flag('--card', 'look');
  if (!archId) die('--archetype <id> is required (see references/looks.json)');
  const looksData = loadLooks();
  const arch = (looksData.archetypes || []).find(a => a.id === archId);
  if (!arch) die(`unknown archetype "${archId}"; valid ids: ${(looksData.archetypes || []).map(a => a.id).join(', ')}`);
  const cf = jr(`private/cards/${cardId}.json`);
  if (!cf || !cf.answer) die(`no answered card private/cards/${cardId}.json. Ask the ONE look card first (3 archetype options for the trade), record it with cards.mjs record --id ${cardId}, then run cards.mjs look`);
  const enums = looksData.enums || {};
  const displayFontClass = (flag('--display-class') || arch.displayFontClass).toLowerCase();
  if (enums.displayFontClass && !enums.displayFontClass.includes(displayFontClass)) die(`--display-class "${displayFontClass}" must be one of ${enums.displayFontClass.join(', ')}`);
  const neutralTemperature = (flag('--neutral-temp') || arch.neutralTemperature).toLowerCase();
  if (enums.neutralTemperature && !enums.neutralTemperature.includes(neutralTemperature)) die(`--neutral-temp "${neutralTemperature}" must be one of ${enums.neutralTemperature.join(', ')}`);
  const radius = normalizeRadiusStep(flag('--radius') || arch.radius);
  if (!radius) die(`--radius must be 0, small, large, pill, or a px/rem value`);
  const heroShape = (flag('--hero-shape') || (arch.heroShapes || [])[0] || '').toLowerCase();
  if (enums.heroShapes && !enums.heroShapes.includes(heroShape)) die(`--hero-shape "${heroShape}" must be one of ${enums.heroShapes.join(', ')}`);
  const rawAccent = flag('--accent-hue') || (arch.accentFamilies || [])[0] || '';
  const accentHue = hueFromInput(rawAccent);
  if (accentHue === null) die(`--accent-hue "${rawAccent}" could not be parsed (pass a hex colour like #FF6B00, degrees 0-359, or a hue family like orange/teal/purple)`);
  const accentHex = /^#[0-9a-f]{3,8}$/i.test(rawAccent) ? rawAccent : undefined;
  const accentFamily = !accentHex && !/^-?\d/.test(rawAccent) ? rawAccent.toLowerCase() : (arch.accentFamilies || [])[0];
  let sameFamilyFields = { sameFamily: false };
  if (rest.includes('--same-family')) {
    const sfCard = flag('--same-family-card'), sfReason = flag('--same-family-reason', '').trim();
    const sfCf = sfCard ? jr(`private/cards/${sfCard}.json`) : null;
    const sfQuote = (flag('--quote') || (sfCf && sfCf.quote) || '').trim();
    if (!sfReason) die('--same-family needs --same-family-reason "<why>"');
    if (!sfCf || !sfCf.answer || !/sibling/i.test(sfCf.answer)) die(`--same-family needs an answered approval card private/cards/${sfCard || '<id>'}.json`);
    if (!sfQuote || /\b(hold|pause|don.t do anything|not yet)\b/i.test(sfQuote)) die('--same-family needs Hadi\'s recorded --quote "<his words>" (not a hold)');
    sameFamilyFields = { sameFamily: true, sameFamilyCard: sfCard, sameFamilyReason: sfReason, sameFamilyQuote: sfQuote };
  }
  const allowFonts = (flag('--allow-fonts', '') || '').split(',').map(s => s.trim()).filter(Boolean);
  const out = {
    id: arch.id, name: arch.name, tone: arch.tone, displayFontClass,
    accentHue, accentFamily, ...(accentHex ? { accentHex } : {}),
    neutralTemperature, radius, heroShape,
    card: cardId, answer: cf.answer, quote: flag('--quote') || cf.quote || undefined,
    ...(allowFonts.length ? { allowFonts } : {}),
    ...sameFamilyFields,
    at: new Date().toISOString(),
  };
  wj('private/LOOK.json', out);
  console.log(`look recorded: ${arch.id} (${arch.tone}, ${displayFontClass}, accent ${accentHue}deg, radius ${radius}, hero ${heroShape})`);
} else if (cmd === 'same-family') {
  const cardId = flag('--card'), reason = flag('--reason', '').trim();
  const lk = jr('private/LOOK.json');
  if (!lk || !lk.id) die('private/LOOK.json is missing; record the look archetype first with cards.mjs look');
  if (!reason) die('--reason "<why the client wants a sibling look>" is required');
  const cf = cardId ? jr(`private/cards/${cardId}.json`) : null;
  if (!cf || !cf.answer || !/sibling/i.test(cf.answer)) die(`no answered approval card private/cards/${cardId || '<id>'}.json`);
  const quote = (flag('--quote') || cf.quote || '').trim();
  if (!quote || /\b(hold|pause|don.t do anything|not yet)\b/i.test(quote)) die('same-family needs Hadi\'s recorded --quote "<his words>" (and not a hold)');
  lk.sameFamily = true; lk.sameFamilyCard = cardId; lk.sameFamilyReason = reason; lk.sameFamilyQuote = quote; lk.sameFamilyAt = new Date().toISOString();
  wj('private/LOOK.json', lk);
  console.log(`same-family waiver recorded on private/LOOK.json (card ${cardId})`);
} else if (cmd === 'assumption') {
  const t = flag('--text'), card = flag('--card'); const cf = jr(`private/cards/${card}.json`);
  if (!t || !cf || !cf.answer || /^(no|leave)/i.test(cf.answer)) die('needs --text and an answered card that approves it');
  const f = 'docs/approved-assumptions.json'; const a = jr(f) || []; a.push({ text: t, card, at: new Date().toISOString() }); wj(f, a); console.log('assumption approved and listed for the handoff');
} else { console.log('usage: cards.mjs record|fallback|look|same-family|decision|check-pass|assumption (see the top of the file)'); process.exit(2); }
