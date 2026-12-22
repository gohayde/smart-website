#!/usr/bin/env node
// Phase 0 tool check. Resolves every sub-skill and command the workflow depends on, runs a no-op where possible, records what it found
// in private/tools.json, and prints the "Council seats:" line for WORKFLOW.md. Required tool missing: exit 1 (stop). Optional missing: the
// fallback is recorded and must be written into WORKFLOW.md and the handoff.
//   node check-tools.mjs [--out private/tools.json]      env SW_SKILL_DIRS=dir1:dir2 adds skill folders to search
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, delimiter, sep, dirname } from 'node:path';
import { homedir } from 'node:os';
import { probeGemini, findGemini, probeCodex, findCodex } from './probe-gemini.mjs';
const out = (i => i > -1 ? process.argv[i + 1] : 'private/tools.json')(process.argv.indexOf('--out'));
const roots = [join(homedir(), '.claude/skills'), join(homedir(), '.claude/plugins'), join(process.cwd(), '.claude/skills'), ...(process.env.SW_SKILL_DIRS || '').split(delimiter).filter(Boolean), ...(process.env.LOCALAPPDATA ? [join(process.env.LOCALAPPDATA, 'Claude-Data'), join(process.env.APPDATA || '', 'Claude')] : [])];
const walk = (d, depth = 0, o = []) => { if (!existsSync(d) || depth > 9) return o; let names = []; try { names = readdirSync(d); } catch { return o; } for (const f of names) { if (f === 'node_modules' || f === '.git') continue; const p = join(d, f); let st; try { st = statSync(p); } catch { continue; } if (st.isDirectory()) walk(p, depth + 1, o); else if (/^SKILL\.md$/i.test(f)) o.push(p); } return o; };
const skills = roots.flatMap(r => walk(r)).map(p => { const t = readFileSync(p, 'utf8'); return { path: p, name: ((t.match(/^name:\s*(.+)$/m) || [])[1] || '').trim(), text: t }; });
const find = n => skills.find(s => s.name === n || s.name.endsWith(':' + n) || s.path.split(/[\\/]/).includes(n));
const res = { when: new Date().toISOString(), skills: {}, scripts: {}, seats: {}, missingRequired: [], missingOptional: [] };
const version = s => ((s.text.match(/^version:\s*(.+)$/m) || [])[1] || 'unknown').trim();
const imp = find('impeccable');
if (!imp) res.missingRequired.push('impeccable (design boss)'); else {
  res.skills.impeccable = { path: imp.path, version: version(imp), commands: {} };
  for (const c of ['init', 'shape', 'document', 'extract', 'critique', 'polish', 'audit', 'harden', 'clarify', 'detect']) { const ok = new RegExp('\\b' + c + '\\b', 'i').test(imp.text); res.skills.impeccable.commands[c] = ok; if (!ok) (['detect'].includes(c) ? res.missingOptional : res.missingRequired).push(`impeccable ${c}`); }
}
const taste = find('design-taste-frontend') || find('taste-skill');
const hall = skills.find(s => /hallmark/i.test(s.path)); const hs = hall ? join(hall.path, '..', 'scripts/sloplint.mjs') : null;
if (taste) res.skills.taste = { path: taste.path, version: version(taste) }; if (hall && hs && existsSync(hs)) res.scripts.hallmark = { path: hs };
if (!taste && !(res.scripts.hallmark)) res.missingRequired.push('one checker: Hallmark sloplint.mjs or Taste skill'); else if (!res.scripts.hallmark) res.missingOptional.push('hallmark sloplint.mjs (fallback: Taste gate)');
const WIN = process.platform === 'win32';
const has = (cmd, args = ['--version']) => { const r = spawnSync(cmd, args, { encoding: 'utf8', shell: WIN }); return r.status === 0 ? (r.stdout || r.stderr).split('\n')[0].trim() : null; };
res.scripts.node = has('node'); if (!res.scripts.node) res.missingRequired.push('node');
res.scripts.playwright = has('node', ['-e', "require('playwright');console.log('ok')"]); if (!res.scripts.playwright) res.missingOptional.push('playwright (fallback: Chrome control only; audit-page.mjs cannot run)');
res.scripts.lighthouse = has('npx', ['--no-install', 'lighthouse', '--version']); if (!res.scripts.lighthouse) res.missingOptional.push('lighthouse (install on first use)');
res.scripts.ffmpeg = has('ffmpeg', ['-version']); res.scripts.gh = has('gh');
// Council seats
for (const [seat, bins] of Object.entries({ codex: ['codex'], gemini: ['gemini', 'agy'] })) { let v = null, bin = null; for (const b of bins) { v = has(b); if (v) { bin = b; break; } }
  if (!v && seat === 'gemini') { const agy = join(homedir(), '.gemini', 'bin', WIN ? 'agy.exe' : 'agy'); if (existsSync(agy)) { { const r = spawnSync(agy, ['--version'], { encoding: 'utf8' }); v = r.status === 0 ? (r.stdout || r.stderr).split('\n')[0].trim() : null; } if (v) bin = agy; } } res.seats[seat] = v ? { ok: true, bin, version: v } : { ok: false }; }
// Gemini gets a REAL unattended test (not only --version): ok | blocked (reason) | missing. The :setup card asks about a fallback when it is not ok.
{ const gb = findGemini(); const pr = gb ? probeGemini(gb) : { status: 'missing', reason: 'no gemini or agy binary found' }; res.seats.gemini = { ok: pr.status === 'ok', status: pr.status, reason: pr.reason, bin: gb || undefined, version: (res.seats.gemini && res.seats.gemini.version) || undefined }; }
// Codex is the first fallback: same real unattended write test.
{ const cb = findCodex(); const pc = cb ? probeCodex(cb) : { status: 'missing', reason: 'no codex binary found' }; res.seats.codex = { ok: pc.status === 'ok', status: pc.status, reason: pc.reason, bin: cb || undefined, version: (res.seats.codex && res.seats.codex.version) || undefined }; }
if (res.seats.codex.status === 'blocked') res.missingOptional.push(`codex is BLOCKED (${res.seats.codex.reason}); it is the first fallback, so fix it or choose Claude in the :setup card`);
if (res.seats.gemini.status === 'blocked') res.missingOptional.push(`gemini is BLOCKED (${res.seats.gemini.reason}); ask the one fallback card in :setup (Codex, then Claude)`);
if (res.seats.codex.status === 'missing') res.missingOptional.push('council seat codex (fallback: HTML mocks by hand; images cannot be generated, ask Hadi once)');
if (res.seats.gemini.status === 'missing') res.missingOptional.push('council seat gemini (fallback: Codex or Claude fills the seat; never promise a Gemini hand-off)');
const chromeCandidates = process.platform === 'win32' ? [process.env['PROGRAMFILES'] + '\\Google\\Chrome\\Application\\chrome.exe', process.env['PROGRAMFILES(X86)'] + '\\Google\\Chrome\\Application\\chrome.exe', process.env['PROGRAMFILES(X86)'] + '\\Microsoft\\Edge\\Application\\msedge.exe', process.env['PROGRAMFILES'] + '\\Microsoft\\Edge\\Application\\msedge.exe'] : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/opt/pw-browsers/chromium'];
res.scripts.browser = chromeCandidates.find(p => p && existsSync(p)) || null; if (!res.scripts.browser) res.missingOptional.push('Chrome or Edge not found in the usual places (Playwright may bring its own Chromium: run npx playwright install chromium)');
mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, JSON.stringify(res, null, 2) + '\n');
console.log('Council seats: ' + Object.entries(res.seats).map(([k, v]) => `${k} ${v.status || (v.ok ? 'ok' : 'missing')}`).join(', '));
if (res.missingOptional.length) console.log('Optional missing (write each fallback in WORKFLOW.md and the handoff):\n- ' + res.missingOptional.join('\n- '));
if (res.missingRequired.length) { console.log('REQUIRED MISSING, STOP:\n- ' + res.missingRequired.join('\n- ')); process.exit(1); }
console.log('tool check ok, saved to ' + out);
