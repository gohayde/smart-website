#!/usr/bin/env node
// Project state and skill pinning. Why: on Rambrij the text came from one copy of the skill (g2) and the gate scripts from another (g3), the
// PC ran v0.2.0 while GitHub was v0.4.0, and AGENTS.md, CONTEXT.md and WORKFLOW.md disagreed (Next.js vs Astro, 20 vs 58 pages). Now:
//   node state.mjs init     record the skill version and path in private/project-state.json (phase 0 does this)
//   node state.mjs show     print version, path, stack, lane, scope, gates and the next step (print this first in every new session)
//   node state.mjs accept   accept a changed skill version on purpose (it is logged); gates stay closed until you do
//   node state.mjs sync     rewrite the STATE block at the top of WORKFLOW.md from the real files, so the docs cannot drift
// gate.mjs calls stateProblems() on every check, so a mixed or changed skill stops the run before anything is written.
import { existsSync, readFileSync, writeFileSync, mkdirSync, realpathSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseDesignSurfaces, readFontExceptions } from './surface-lib.mjs';
const HERE = dirname(fileURLToPath(import.meta.url));
const FILE = 'private/project-state.json';
const jr = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
export const readState = () => jr(FILE);
function skillNow() {
  let root = HERE; try { root = realpathSync(HERE); } catch {}
  const pj = jr(join(root, '..', '..', '..', '.claude-plugin', 'plugin.json')) || jr(join(root, 'VERSION.json')); // VERSION.json: written by install-hooks.mjs into the project copy
  return { version: (pj && pj.version) || 'unknown', path: join(root, '..') };
}
export function stateProblems({ init = false } = {}) {
  const now = skillNow(); const st = readState();
  if (!init && !st) return ['no private/project-state.json: run `node scripts/state.mjs init` (it pins the skill version; phase 0 does it). Without a pin two copies of the skill can mix'];
  if (init || !st) { if (init) { mkdirSync('private', { recursive: true }); writeFileSync(FILE, JSON.stringify({ skillVersion: now.version, skillPath: now.path, createdAt: new Date().toISOString(), accepted: [] }, null, 2) + '\n'); } return []; }
  const bad = [];
  if (st.skillVersion !== now.version && !(st.accepted || []).includes(now.version)) bad.push(`the skill changed since this project started: pinned ${st.skillVersion}, running ${now.version} (${now.path}). Two copies of the skill must never mix. Update to one version, then run: node scripts/state.mjs accept`);
  return bad;
}
const git = a => { try { return (spawnSyncSafe('git', a) || '').trim(); } catch { return ''; } };
import { spawnSync } from 'node:child_process';
function spawnSyncSafe(c, a) { const r = spawnSync(c, a, { encoding: 'utf8' }); return r.status === 0 ? r.stdout : ''; }
function facts() {
  const ag = existsSync('AGENTS.md') ? readFileSync('AGENTS.md', 'utf8') : ''; const stk = (ag.match(/^\s*(?:[-*]\s+)?(?:\*\*)?Stack(?:\*\*)?:\s*(?:\*\*)?\s*`?([\w-]+)/im) || [])[1] || 'unknown';
  const sc = existsSync('SCOPE.md') ? readFileSync('SCOPE.md', 'utf8') : ''; const scope = /Scope:\s*full/i.test(sc) ? 'full' : 'home-first (default)';
  const lane = existsSync('private/lane.txt') ? readFileSync('private/lane.txt', 'utf8').trim() : 'not chosen';
  const log = existsSync('private/phase-log.jsonl') ? readFileSync('private/phase-log.jsonl', 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
  const done = {}; for (const e of log) { if (e.event === 'done') done[e.phase] = e; if (e.event === 'reopen') delete done[e.phase]; }
  const names = ['Setup check', 'Lane', 'Interview, research, brief', 'Init, look, style sheet', 'Sitemap, content, section map', 'Mock and assets', 'Build', 'Score and fix loop', 'Finish', 'Handoff'];
  let next = names.findIndex((_, i) => !done[i]);
  // The command to run next. Gate 7 holds two commands: :score (the rounds) and then :pass (the nine proposals and their cards).
  const rc = existsSync('private/receipts') ? readdirSync('private/receipts').filter(f => /^\d+-.*\.json$/.test(f)).map(f => jr(join('private/receipts', f))).filter(r => r && r.status === 'ok').map(r => r.id) : [];
  const COMMANDS = ['setup', 'lane', 'research', 'style', 'plan', 'mock', 'home', 'score', 'finish', 'handoff'];
  const pagesOpen = /Scope:\s*full/i.test(sc) && log.some(e => e.event === 'pages-open');
  let nextCmd = next === -1 ? (/Scope:\s*full/i.test(sc) ? 'status (all gates done)' : 'pages (only after Hadi approves Home with the client\'s feedback)') : (next === 6 && pagesOpen ? 'pages' : COMMANDS[next]);
  if (next === 7 && !pagesOpen && rc.some(i => /^score-\d+$/.test(i)) && !rc.includes('pass-decisions')) nextCmd = rc.includes('impeccable-critique-prepass') ? 'pass' : 'score (rounds), then pass';
  const wf = existsSync('WORKFLOW.md') ? readFileSync('WORKFLOW.md', 'utf8') : ''; const held = ((wf.match(/##\s*Held\s*\n([\s\S]*?)(\n##\s|$)/i) || [])[1] || '').split('\n').filter(l => /^\s*[-*]\s+\S/.test(l) && !/\[(done|dropped)\]/i.test(l)).map(l => l.replace(/^\s*[-*]\s+/, ''));
  const look = jr('private/LOOK.json');
  const ds = existsSync('DESIGN.md') ? parseDesignSurfaces('DESIGN.md') : null;
  const fontExceptions = readFontExceptions();
  return { stk, scope, lane, done, names, next, nextCmd, held, look, ds, fontExceptions, commit: git(['rev-parse', '--short', 'HEAD']), branch: git(['rev-parse', '--abbrev-ref', 'HEAD']) };
}
const cmd = process.argv[2];
if ((process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) || (process.argv[1] || '').endsWith('state.mjs')) {
  if (cmd === 'init') { const b = stateProblems({ init: true }); console.log('pinned skill ' + skillNow().version + ' at ' + skillNow().path); }
  else if (cmd === 'accept') { const st = readState() || {}; const now = skillNow(); st.accepted = [...new Set([...(st.accepted || []), now.version])]; mkdirSync('private', { recursive: true }); writeFileSync(FILE, JSON.stringify(st, null, 2) + '\n'); console.log('accepted skill version ' + now.version + ' (logged in private/project-state.json; add a line to WORKFLOW.md change log)'); }
  else if (cmd === 'show' || cmd === 'sync') {
    const f = facts(); const now = skillNow(); const st = readState();
    const lookLine = f.look && f.look.id ? `Look: ${f.look.id} (${f.look.tone || 'calm'}, ${f.look.displayFontClass || '?'}, hero: ${f.look.heroShape || '?'})${f.look.sameFamily ? ' [sameFamily]' : ''}` : null;
    const surfLine = f.ds && f.ds.names.length ? `Surfaces: ${f.ds.names.join(', ')}${f.ds.defaultSurface ? ` (default: ${f.ds.defaultSurface})` : ''}` : null;
    const fontExLine = f.fontExceptions && f.fontExceptions.length ? `Font exception: ${f.fontExceptions.join(', ')}` : null;
    const lines = [`Skill: smart-website ${now.version} (${now.path})${st && st.skillVersion !== now.version ? '  MISMATCH: project pinned ' + st.skillVersion : ''}`, `Stack: ${f.stk}   Lane: ${f.lane}   Scope: ${f.scope}`, ...(lookLine ? [lookLine] : []), ...(surfLine ? [surfLine] : []), ...(fontExLine ? [fontExLine] : []), `Branch: ${f.branch || 'n/a'} @ ${f.commit || 'n/a'}`,
      'Gates: ' + f.names.map((n, i) => `${i} ${f.done[i] ? (f.done[i].backfill ? 'BACKFILLED' : 'done') : 'open'}`).join(' | '), `Next: ${f.next === -1 ? 'all gates done' : 'phase ' + f.next + ' (' + f.names[f.next] + ')'}`, `Next command: /smart-website:${f.nextCmd}`, ...(f.held.length ? [`Held (waiting for a later pass): ${f.held.join('; ')}`] : [])];
    console.log(lines.join('\n'));
    // Explain git words once, in one plain line, the first time a project meets them.
    if (cmd === 'show' && st && !(st.explained || []).includes('pr')) { const r = spawnSync('gh', ['pr', 'list', '--head', f.branch || '', '--state', 'open', '--json', 'number'], { encoding: 'utf8', timeout: 8000 }); if (r.status === 0 && /"number"/.test(r.stdout || '')) { console.log('A "pull request" is a proposal to add our changes to the main version. "Merge" accepts it.'); st.explained = [...(st.explained || []), 'pr']; writeFileSync(FILE, JSON.stringify(st, null, 2) + '\n'); } }
    if (cmd === 'sync' && existsSync('WORKFLOW.md')) {
      const block = `<!-- STATE:BEGIN generated by scripts/state.mjs sync; do not edit by hand -->\n${lines.map(l => '- ' + l).join('\n')}\n<!-- STATE:END -->`;
      let w = readFileSync('WORKFLOW.md', 'utf8'); w = /<!-- STATE:BEGIN/.test(w) ? w.replace(/<!-- STATE:BEGIN[\s\S]*?<!-- STATE:END -->/, block) : block + '\n\n' + w; writeFileSync('WORKFLOW.md', w); console.log('WORKFLOW.md state block updated');
    }
  } else if (cmd) { console.log('usage: state.mjs init|show|accept|sync'); process.exit(2); }
}
