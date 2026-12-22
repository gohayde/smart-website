#!/usr/bin/env node
// Council hand-off gate. Why: a Gemini hand-off was promised on a PC with no Gemini CLI. All image, icon and 3D work goes out as ONE batch
// with a written brief, and the report must come back with proof.
//   node council-gate.mjs start --seat codex --brief private/handoffs/<name>.md      refuses if the seat is missing in private/tools.json
//   node council-gate.mjs report --report private/handoffs/<name>-report.md           refuses if proof is missing
//   node council-gate.mjs merge --branch <branch> [--release]                                      refuses unless gate.mjs guard merge is open and build and lint-tokens have receipts
// The brief must contain these headings: Branch, Worktree, Size limits, May touch, Deliverables. The report: Model used, Files (with sizes),
// Screenshots. After each report, stop the Remote Control session (stop_remote_control) and record that in WORKFLOW.md.
import { sameShip } from './export-lib.mjs';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const [mode, ...rest] = process.argv.slice(2); const flag = (n, d) => { const i = rest.indexOf(n); return i > -1 ? rest[i + 1] : d; };
const bad = [];
const tools = existsSync('private/tools.json') ? JSON.parse(readFileSync('private/tools.json', 'utf8')) : null;
if (mode === 'start') {
  const seat = flag('--seat'); const brief = flag('--brief');
  if (!tools) bad.push('private/tools.json missing: run phase 0 (check-tools.mjs) first');
  else if (!tools.seats[seat] || !tools.seats[seat].ok) bad.push(`council seat "${seat}" is not available on this PC (recorded in private/tools.json). Do not promise this hand-off; use the recorded fallback and tell Hadi once`);
  if (!brief || !existsSync(brief)) bad.push('brief file missing (--brief)'); else { const t = readFileSync(brief, 'utf8'); for (const h of ['Branch', 'Worktree', 'Size limits', 'May touch', 'Deliverables']) if (!new RegExp('^#{1,4}\\s*' + h, 'im').test(t)) bad.push(`brief has no "${h}" heading`); }
} else if (mode === 'report') {
  const r = flag('--report'); if (!r || !existsSync(r)) bad.push('report file missing (--report)'); else { const t = readFileSync(r, 'utf8'); for (const h of ['Model used', 'Files', 'Screenshots']) if (!new RegExp('^#{1,4}\\s*' + h, 'im').test(t)) bad.push(`report has no "${h}" heading`); if (!/\d+(\.\d+)?\s*(kb|k|mb|m|b|bytes)\b/i.test(t)) bad.push('report lists no file sizes'); }
} else if (mode === 'merge') {
  const br = flag('--branch'); if (!br) bad.push('--branch <branch> is required so the receipts can be tied to what is merged'); else if (spawnSync('git', ['rev-parse', '--verify', br], { encoding: 'utf8' }).status !== 0) bad.push(`branch "${br}" does not exist in this checkout`);
  const release = rest.includes('--release');
  if (release && br) { try { const ent = readFileSync('private/phase-log.jsonl', 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)); let e9 = null; for (const e of ent) { if (e.event === 'done' && e.phase === 9) e9 = e; if (e.event === 'reopen' && e.phase === 9) e9 = null; } const tip = spawnSync('git', ['rev-parse', br], { encoding: 'utf8' }); if (!e9) bad.push('phase 9 is not logged done: nothing was approved for release'); else if (tip.status !== 0) bad.push(`cannot read the tip of ${br}`); else if (!e9.exportDigest || !e9.exportCommit) bad.push('the phase 9 approval has no export digest and commit (an old-style entry); get a new yes on a fresh export'); else if (e9.exportCommit !== 'no-git' && !sameShip(e9.exportCommit, tip.stdout.trim())) bad.push(`branch ${br} is at ${tip.stdout.trim().slice(0, 10)}, but Hadi approved the export cut from ${String(e9.exportCommit).slice(0, 10)}; release only that commit`); } catch (err) { bad.push('cannot verify the approved export (phase log unreadable): ' + String(err.message || err).slice(0, 80)); } } // a guest branch (images, icons, 3D) merges into the working branch under the build door; --release is the merge to the live branch
  // The merge door: every gate to 8 must be verified, none backfilled (gate.mjs guard merge), plus build and token lint receipts.
  if (release) { const ec = spawnSync('node', [join(dirname(fileURLToPath(import.meta.url)), 'gate.mjs'), 'export-check'], { encoding: 'utf8' }); if (ec.status !== 0) bad.push('export check failed: ' + (ec.stdout || '').trim().split('\n').slice(1, 3).join(' ')); }
  const gm = spawnSync('node', [join(dirname(fileURLToPath(import.meta.url)), 'gate.mjs'), 'guard', release ? 'merge' : 'push'], { encoding: 'utf8' }); if (gm.status !== 0) bad.push('gate guard merge is closed:\n  ' + (gm.stdout || gm.stderr).split('\n').filter(Boolean).slice(0, 8).join('\n  '));
  for (const id of ['build', 'lint-tokens']) { const ok = existsSync('private/receipts') && readdirSync('private/receipts').filter(f => /^\d+-/.test(f)).some(f => { try { const j = JSON.parse(readFileSync('private/receipts/' + f, 'utf8')); return j.id === id && j.status === 'ok'; } catch { return false; } }); if (!ok) bad.push(`no ok receipt "${id}" yet; merge only after build and token lint`); }
} else { console.log('usage: council-gate.mjs start|report|merge ...'); process.exit(2); }
if (bad.length) { console.log(`COUNCIL ${mode.toUpperCase()} REFUSED\n- ` + bad.join('\n- ')); process.exit(1); }
console.log(`council ${mode} ok`);
