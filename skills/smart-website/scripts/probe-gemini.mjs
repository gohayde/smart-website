#!/usr/bin/env node
// Real Gemini test for phase 0. Why: in the Rambrij build Gemini could not get file permissions and could not run unattended, so Codex
// ran all nine pass commands, and nobody knew until the stage started. This starts Gemini in a throwaway folder (a git worktree when we
// are in a repo) with the non-interactive and auto-approve flags it lists in --help, asks it for one cheap job, and requires a written patch.
//   node probe-gemini.mjs [--bin <path>] [--timeout 180]   prints one JSON line: { status: "ok" | "blocked" | "missing", reason, bin }
// Env SW_GEMINI_BIN overrides the binary (the selftest uses a fake one). Honest limit: it proves Gemini CAN write a patch unattended
// right now; it cannot prove the flags are the ones a future Gemini release wants.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, existsSync, readFileSync, statSync, rmSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
// On Windows a .cmd or .bat needs a shell, an .exe (agy.exe) must NOT get one: the shell mangles a long prompt.
const needsShell = b => process.platform === 'win32' && (/\.(cmd|bat)$/i.test(b) || (!/\.\w+$/.test(b) && !/^agy$/i.test(b)));
export function probeGemini(bin, timeoutSec = 180) {
  const WIN = needsShell(bin);
  if (!bin) return { status: 'missing', reason: 'no gemini or agy binary found' };
  const help = spawnSync(bin, ['--help'], { encoding: 'utf8', shell: WIN }); const h = (help.stdout || '') + (help.stderr || '');
  if (help.error || (help.status !== 0 && !h.trim())) return { status: 'missing', reason: `${bin} --help did not run`, bin };
  const promptFlag = (h.match(/(^|\s)(--prompt|-p|--print|--message|-m)\b/m) || [])[2];
  const auto = /--approval-mode/.test(h) ? ['--approval-mode', 'yolo'] : (h.match(/--(yolo|auto-approve|dangerously-skip-permissions|allow-all|accept-all)\b/) ? ['--' + h.match(/--(yolo|auto-approve|dangerously-skip-permissions|allow-all|accept-all)\b/)[1]] : (/(^|\s)-y\b/m.test(h) ? ['-y'] : null));
  if (!promptFlag) return { status: 'blocked', reason: 'no non-interactive flag (-p, --prompt) in --help, so it cannot run unattended', bin };
  if (!auto) return { status: 'blocked', reason: 'no auto-approve flag (--yolo, --approval-mode) in --help, so it stops to ask for file permissions', bin };
  let dir = mkdtempSync(join(tmpdir(), 'sw-gemini-probe-')); let wt = false;
  const g = spawnSync('git', ['worktree', 'add', '--detach', dir], { encoding: 'utf8' }); wt = g.status === 0;
  const prompt = 'Probe, do not ask me anything. Run one cheap design check on this folder (for example list the largest stylesheet) and write your proposed patch as a unified diff, or the single word NOPATCH followed by one line why, to a file named probe.patch in the current folder. Then stop.';
  const winPrompt = WIN && needsShell(bin) ? '"' + prompt.replace(/"/g, "'") + '"' : prompt; // a .cmd wrapper runs through cmd.exe, which splits an unquoted prompt at the spaces
  const r = spawnSync(bin, [...auto, promptFlag, winPrompt], { cwd: dir, encoding: 'utf8', timeout: timeoutSec * 1000, shell: WIN });
  const out = ((r.stdout || '') + (r.stderr || '')).trim(); const pf = join(dir, 'probe.patch');
  const wrote = existsSync(pf) && statSync(pf).size > 0;
  const res = wrote ? { status: 'ok', reason: 'wrote probe.patch unattended', bin } : { status: 'blocked', bin, reason: r.error && r.error.code === 'ETIMEDOUT' ? `did not finish unattended in ${timeoutSec}s` : (out.split('\n').filter(l => /permission|denied|approve|sign.?in|log.?in|auth|expired|quota|not allowed|trust/i.test(l)).pop() || out.split('\n').pop() || `exit ${r.status}, no patch written`).slice(0, 200) };
  try { if (wt) spawnSync('git', ['worktree', 'remove', '--force', dir]); rmSync(dir, { recursive: true, force: true }); } catch {}
  return res;
}
// How to run one real job on a seat, unattended: the same flags the probes proved. Gemini (agy) takes no prompt on stdin and a long prompt on the
// command line breaks on Windows, so the prompt goes in a FILE and only a short pointer is passed; Codex reads the whole prompt on stdin.
export function runnerSpec(seat, bin, promptFile, promptText) {
  const sh = needsShell(bin);
  if (seat === 'codex') { const h = (r => (r.stdout || '') + (r.stderr || ''))(spawnSync(bin, ['exec', '--help'], { encoding: 'utf8', shell: sh })); return { bin, args: ['exec', ...(/--full-auto/.test(h) ? ['--full-auto'] : ['--sandbox', 'workspace-write']), ...(/--skip-git-repo-check/.test(h) ? ['--skip-git-repo-check'] : []), '-'], input: promptText, shell: sh }; }
  const h = (r => (r.stdout || '') + (r.stderr || ''))(spawnSync(bin, ['--help'], { encoding: 'utf8', shell: sh }));
  const promptFlag = (h.match(/(^|\s)(--prompt|-p|--print|--message|-m)\b/m) || [])[2];
  const am = h.match(/--(yolo|auto-approve|dangerously-skip-permissions|allow-all|accept-all)\b/); const auto = /--approval-mode/.test(h) ? ['--approval-mode', 'yolo'] : (am ? ['--' + am[1]] : null);
  if (!promptFlag || !auto) return { error: `${bin} cannot run unattended (needs ${!promptFlag ? 'a -p/--prompt flag' : 'an auto-approve flag'}); re-run phase 0 (check-tools.mjs)` };
  const pointer = `Read the file ${String(promptFile).replace(/\\/g, '/')} and do exactly what it says. Do not ask me anything.`; // (a path with spaces is fine: the whole pointer is one quoted argument)
  return { bin: sh && /\s/.test(bin) && !/^".*"$/.test(bin) ? '"' + bin + '"' : bin, args: [...auto, promptFlag, needsShell(bin) ? '"' + pointer + '"' : pointer], shell: sh };
}
export function findGemini() {
  const WIN = process.platform === 'win32'; if (process.env.SW_GEMINI_BIN) return process.env.SW_GEMINI_BIN;
  for (const b of ['gemini', 'agy']) { const r = spawnSync(b, ['--version'], { encoding: 'utf8', shell: needsShell(b) }); if (r.status === 0) return b; }
  const agy = join(homedir(), '.gemini', 'bin', WIN ? 'agy.exe' : 'agy'); return existsSync(agy) ? agy : null;
}
// Codex is the first fallback, so it gets the same real unattended write test (`codex exec` with its auto flag from --help).
export function findCodex() { if (process.env.SW_CODEX_BIN) return process.env.SW_CODEX_BIN; const r = spawnSync('codex', ['--version'], { encoding: 'utf8', shell: needsShell('codex') }); return r.status === 0 ? 'codex' : null; }
export function probeCodex(bin, timeoutSec = 180) {
  if (!bin) return { status: 'missing', reason: 'no codex binary found' };
  const sh = needsShell(bin); const help = spawnSync(bin, ['exec', '--help'], { encoding: 'utf8', shell: sh }); const h = (help.stdout || '') + (help.stderr || '');
  if (help.error || (help.status !== 0 && !h.trim())) return { status: 'missing', reason: `${bin} exec --help did not run`, bin };
  const auto = /--sandbox/.test(h) ? ['--sandbox', 'workspace-write'] : (/--full-auto/.test(h) ? ['--full-auto'] : null);
  if (!auto) return { status: 'blocked', reason: 'no --full-auto or --sandbox flag in `codex exec --help`, so it cannot write files unattended', bin };
  const dir = mkdtempSync(join(tmpdir(), 'sw-codex-probe-')); const g = spawnSync('git', ['worktree', 'add', '--detach', dir], { encoding: 'utf8' }); const wt = g.status === 0;
  const prompt = 'Probe, do not ask me anything. Write a file named probe.patch in the current folder containing a tiny unified diff, or the single word NOPATCH followed by one line why. Then stop.';
  // The prompt goes in on stdin (`-`): codex is a .cmd wrapper on Windows, a shell splits a long prompt at its spaces.
  const r = spawnSync(bin, ['exec', ...auto, ...(/--skip-git-repo-check/.test(h) ? ['--skip-git-repo-check'] : []), '-'], { cwd: dir, input: prompt, encoding: 'utf8', timeout: timeoutSec * 1000, shell: sh });
  const out = ((r.stdout || '') + (r.stderr || '')).trim(); const pf = join(dir, 'probe.patch'); const wrote = existsSync(pf) && statSync(pf).size > 0;
  const res = wrote ? { status: 'ok', reason: 'wrote probe.patch unattended', bin } : { status: 'blocked', bin, reason: r.error && r.error.code === 'ETIMEDOUT' ? `did not finish unattended in ${timeoutSec}s` : (out.split('\n').filter(l => /permission|denied|approve|sign.?in|log.?in|auth|expired|quota|sandbox|not allowed|trust/i.test(l)).pop() || out.split('\n').pop() || `exit ${r.status}, no patch written`).slice(0, 200) };
  try { if (wt) spawnSync('git', ['worktree', 'remove', '--force', dir]); rmSync(dir, { recursive: true, force: true }); } catch {}
  return res;
}
if (process.argv[1] && process.argv[1].endsWith('probe-gemini.mjs')) console.log(JSON.stringify(process.argv.includes('--codex') ? probeCodex(arg('--bin', findCodex()), Number(arg('--timeout', 180))) : probeGemini(arg('--bin', findGemini()), Number(arg('--timeout', 180)))));
