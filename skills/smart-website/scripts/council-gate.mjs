#!/usr/bin/env node
// Council hand-off gate. Why: a Gemini hand-off was promised on a PC with no Gemini CLI. All image, icon and 3D work goes out as ONE batch
// with a written brief, and the report must come back with proof.
//   node council-gate.mjs start --seat codex --brief private/handoffs/<name>.md      refuses if the seat is missing in private/tools.json
//   node council-gate.mjs report --report private/handoffs/<name>-report.md           refuses if proof is missing
//   node council-gate.mjs merge --branch <branch>                                      refuses unless build, lint-tokens and a visual check have receipts
// The brief must contain these headings: Branch, Worktree, Size limits, May touch, Deliverables. The report: Model used, Files (with sizes),
// Screenshots. After each report, stop the Remote Control session (stop_remote_control) and record that in WORKFLOW.md.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
const [mode, ...rest] = process.argv.slice(2); const flag = (n, d) => { const i = rest.indexOf(n); return i > -1 ? rest[i + 1] : d; };
const bad = [];
const tools = existsSync('private/tools.json') ? JSON.parse(readFileSync('private/tools.json', 'utf8')) : null;
if (mode === 'start') {
  const seat = flag('--seat'); const brief = flag('--brief');
  if (!tools) bad.push('private/tools.json missing: run phase 0 (check-tools.mjs) first');
  else if (!tools.seats[seat] || !tools.seats[seat].ok) bad.push(`council seat "${seat}" is not available on this PC (recorded in private/tools.json). Do not promise this hand-off; use the recorded fallback and tell Hadi once`);
  if (!brief || !existsSync(brief)) bad.push('brief file missing (--brief)'); else { const t = readFileSync(brief, 'utf8'); for (const h of ['Branch', 'Worktree', 'Size limits', 'May touch', 'Deliverables']) if (!new RegExp('^#{1,4}\\s*' + h, 'im').test(t)) bad.push(`brief has no "${h}" heading`); }
} else if (mode === 'report') {
  const r = flag('--report'); if (!r || !existsSync(r)) bad.push('report file missing (--report)'); else { const t = readFileSync(r, 'utf8'); for (const h of ['Model used', 'Files', 'Screenshots']) if (!new RegExp('^#{1,4}\\s*' + h, 'im').test(t)) bad.push(`report has no "${h}" heading`); if (!/\d+\s*(kb|mb|bytes)/i.test(t)) bad.push('report lists no file sizes'); }
} else if (mode === 'merge') {
  const rc = ex => existsSync('private/receipts') && readdirSync('private/receipts').some(f => f.includes(ex));
  for (const id of ['build', 'lint-tokens', 'visual-check']) { const ok = existsSync('private/receipts') && readdirSync('private/receipts').filter(f => /^\d+-/.test(f)).some(f => { try { const j = JSON.parse(readFileSync('private/receipts/' + f, 'utf8')); return j.id === id && j.status === 'ok'; } catch { return false; } }); if (!ok) bad.push(`no ok receipt "${id}" yet; merge only after build, token lint and a visual check`); }
} else { console.log('usage: council-gate.mjs start|report|merge ...'); process.exit(2); }
if (bad.length) { console.log(`COUNCIL ${mode.toUpperCase()} REFUSED\n- ` + bad.join('\n- ')); process.exit(1); }
console.log(`council ${mode} ok`);
