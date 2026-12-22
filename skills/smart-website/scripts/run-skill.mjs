#!/usr/bin/env node
// Receipts. Why: on the Rambrij build every sub-skill call was honour-system and gates only checked that files existed,
// so hand-typed DESIGN.md and PRODUCT.md passed gate 3. A receipt records what ran, what it read, what it wrote (SHA-256) and
// how it ended. gate.mjs verifies receipts and re-hashes the outputs, so a hand edit after the receipt fails the gate.
//
// Two modes (run from the project root):
//   1. Exec mode, the tool runs here and the exit status is recorded:
//      node run-skill.mjs <skill> <command> --id <receipt-id> --exec "<shell command>" [--writes a,b] [--reads a,b] [--version v] [--reason r]
//   2. Handoff mode, for slash sub-skills the agent runs itself (/impeccable init and so on). Three steps, in order:
//      node run-skill.mjs --begin <skill> <command> --id <receipt-id>      stamps the start time (no outputs may be older)
//      ... the agent runs the sub-skill (Skill tool) ...
//      node run-skill.mjs <skill> <command> --id <receipt-id> --writes PRODUCT.md [--reads brief.md] [--evidence path] [--version v] [--reason r]
//      Outputs listed in --writes must exist and have been modified after --begin, or the receipt is refused.
// Paths accept `dir/*.png` style globs. --reason is REQUIRED when a receipt with the same id already exists and its outputs
// were changed since (a hand edit): the new receipt is then marked handEdit and listed in status and handoff.
// What a receipt proves: the outputs were produced inside a recorded window and are byte-for-byte what was recorded. It cannot
// prove the model followed every instruction inside a sub-skill; the gate output checks (schemas, lint, measurements) cover that.
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { join, dirname, basename } from 'node:path';
import { registryProblem } from './registry.mjs';

const argv = process.argv.slice(2);
const begin = argv[0] === '--begin'; const a = begin ? argv.slice(1) : argv;
const [skill, command] = a; const rest = a.slice(2);
const flag = (n, d) => { const i = rest.indexOf(n); return i > -1 && rest[i + 1] !== undefined && !rest[i + 1].startsWith('--') ? rest[i + 1] : d; };
if (!skill || !command || skill.startsWith('--')) { console.log('usage: run-skill.mjs [--begin] <skill> <command> --id <id> [--exec "cmd"] [--writes a,b] [--reads a,b] [--version v] [--reason r] [--evidence path] [--ran-by gemini|codex|claude]'); process.exit(2); }
const id = flag('--id', `${skill}-${command}`);
const DIR = 'private/receipts'; mkdirSync(DIR, { recursive: true });
const sha = f => createHash('sha256').update(readFileSync(f)).digest('hex');
const expand = list => (list || '').split(',').map(s => s.trim()).filter(Boolean).flatMap(p => {
  if (!p.includes('*')) return [p]; const d = dirname(p); const re = new RegExp('^' + basename(p).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
  return existsSync(d) ? readdirSync(d).filter(f => re.test(f) && statSync(join(d, f)).isFile()).map(f => join(d, f)) : [];
});
const pend = join(DIR, `.pending-${id}.json`);
// Digest of the site source. A :pass command only PROPOSES a patch, so the digest must be the same at begin and at finish.
const srcDigest = () => { const h = createHash('sha256'); const walk = d => { if (!existsSync(d)) return; for (const f of readdirSync(d).sort()) { if (f === 'node_modules' || f.startsWith('.')) continue; const p = join(d, f); statSync(p).isDirectory() ? walk(p) : h.update(p + readFileSync(p)); } }; ['src', 'public', 'content'].forEach(walk); return h.digest('hex'); };
if (begin) { writeFileSync(pend, JSON.stringify({ id, skill, command, started: new Date().toISOString(), srcDigest: srcDigest() })); console.log(`begun: ${id}. Now run the sub-skill, then call run-skill.mjs again with --writes.`); process.exit(0); }

const all = existsSync(DIR) ? readdirSync(DIR).filter(f => /^\d+-.*\.json$/.test(f)) : [];
const prev = all.map(f => JSON.parse(readFileSync(join(DIR, f), 'utf8'))).filter(r => r.id === id && r.status === 'ok').pop();
const execCmd = flag('--exec'); const reads = expand(flag('--reads')), writes = expand(flag('--writes'));
let started = new Date().toISOString(), status = 'ok', mode = 'handoff', output = '';
if (execCmd) {
  mode = 'exec'; started = new Date().toISOString(); const r = spawnSync(execCmd, { shell: true, encoding: 'utf8' }); output = ((r.stdout || '') + (r.stderr || '')).slice(-4000); console.log(output); status = r.status === 0 ? 'ok' : 'failed';
} else {
  if (!existsSync(pend)) { console.error(`REFUSED: no --begin for ${id}. Run: node run-skill.mjs --begin ${skill} ${command} --id ${id}  before the sub-skill, never after.`); process.exit(1); }
  const p = JSON.parse(readFileSync(pend, 'utf8')); started = p.started; var srcChanged = !!p.srcDigest && p.srcDigest !== srcDigest();
  const stale = writes.filter(f => !existsSync(f) || statSync(f).mtimeMs + 1500 < Date.parse(started));
  const wanted = flag('--writes') ? (flag('--writes').split(',').map(s => s.trim()).filter(Boolean)) : [];
  if (stale.length || (wanted.length && !writes.length)) { console.error(`REFUSED: ${id} outputs missing or older than the begin stamp (${started}): ${(stale.length ? stale : wanted).join(', ')}. The sub-skill did not write them in this window.`); process.exit(1); }
}
if (mode === 'handoff' && !flag('--writes') && !flag('--evidence')) { console.error(`REFUSED: ${id} lists no --writes. A receipt with no outputs proves nothing. Name the files the step produced (or --evidence <file> for a check whose output is a report).`); process.exit(1); }
if (mode === 'exec' && status === 'ok') { const old = writes.filter(f => statSync(f).mtime < new Date(new Date(started).getTime() - 1500)); if (old.length) { console.error(`REFUSED: ${id} outputs were not written by this run: ${old.join(', ')}`); process.exit(1); } }
const ev = flag('--evidence'); if (ev && !existsSync(ev)) { console.error(`REFUSED: --evidence ${ev} does not exist`); process.exit(1); }
if (ev && !writes.includes(ev)) writes.push(ev);
const missing = writes.filter(f => !existsSync(f)); if (missing.length) { console.error('REFUSED: outputs do not exist: ' + missing.join(', ')); process.exit(1); }
const wh = writes.map(f => ({ path: f, sha256: sha(f) })); const rh = reads.filter(existsSync).map(f => ({ path: f, sha256: sha(f) }));
let handEdit = false;
if (prev) { const changed = (prev.writes || []).some(w => !existsSync(w.path) || sha(w.path) !== w.sha256); if (changed || writes.some(f => !(prev.writes || []).find(w => w.path === f))) { handEdit = true; if (!flag('--reason')) { console.error(`REFUSED: ${id} already has a receipt and its outputs changed since. Pass --reason "<why>"; it will be listed as a hand edit in status and the handoff.`); process.exit(1); } } }
const seq = String(Math.max(0, ...all.map(f => parseInt(f, 10) || 0)) + 1).padStart(3, '0');
const rec = { id, seq: Number(seq), skill, command, version: flag('--version', 'unknown'), args: rest.filter(x => !x.startsWith('--')).slice(0, 10), mode, started, ended: new Date().toISOString(), reads: rh, writes: wh, status, reason: flag('--reason') || undefined, handEdit, evidence: flag('--evidence') || undefined, execCommand: execCmd || undefined, ranBy: flag('--ran-by') || undefined, srcChanged: typeof srcChanged === 'undefined' ? undefined : srcChanged, output: mode === 'exec' ? output.slice(-800) : undefined };
const bad = registryProblem(rec); if (bad && status === 'ok') { console.error('REFUSED: ' + bad); process.exit(1); }
writeFileSync(join(DIR, `${seq}-${skill}-${command}.json`.replace(/[^\w.-]/g, '_')), JSON.stringify(rec, null, 2) + '\n');
if (existsSync(pend)) unlinkSync(pend);
console.log(`receipt ${seq}: ${id} ${status}${handEdit ? ' (HAND EDIT: ' + rec.reason + ')' : ''}; ${wh.length} output(s) hashed`);
process.exit(status === 'ok' ? 0 : 1);
