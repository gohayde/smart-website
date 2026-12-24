#!/usr/bin/env node
// Self test for the gates (run it after any change to scripts/: `node scripts/selftest.mjs`). Builds a throwaway project in a temp folder and
// tries to cheat every door. Every cheat must fail; the honest path must pass. Exit 1 if any expectation is wrong.
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, existsSync, rmSync, chmodSync, readdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const S = dirname(fileURLToPath(import.meta.url));
const refFile = name => [join(S, '..', 'references', name), join(S, name)].find(existsSync);
if (process.argv.includes('--check-refs')) {
  const miss = ['looks.json', 'builds-registry.json'].filter(f => { const p = refFile(f); if (!p) return true; try { JSON.parse(readFileSync(p, 'utf8')); return false; } catch { return true; } });
  if (miss.length) { console.error('MISSING REFS: ' + miss.join(', ')); process.exit(1); }
  console.log('refs ok'); process.exit(0);
}
const dir = mkdtempSync(join(tmpdir(), 'sw-selftest-'));
const run = (script, ...args) => spawnSync('node', [join(S, script), ...args], { cwd: dir, encoding: 'utf8' });
const w = (f, t) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), t); };
let fails = 0; const t = (name, cond, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  ' + extra}`); if (!cond) fails++; };
const out = r => (r.stdout || '') + (r.stderr || '');

// 1. a receipt cannot be faked with echo, with no outputs, or by the wrong skill
w('PRODUCT.md', 'x'.repeat(300));
let r = run('run-skill.mjs', 'fake', 'fake', '--id', 'impeccable-init', '--exec', 'echo ok', '--writes', 'PRODUCT.md');
t('echo receipt for impeccable-init is refused', r.status !== 0, out(r));
r = run('run-skill.mjs', '--begin', 'impeccable', 'init', '--id', 'impeccable-init'); r = run('run-skill.mjs', 'impeccable', 'init', '--id', 'impeccable-init');
t('slash-skill receipt with no --writes is refused', r.status !== 0, out(r));
w('private/x.txt', 'hello'); r = run('run-skill.mjs', 'smart-website', 'tool-check', '--id', 'tool-check', '--exec', 'echo ok', '--writes', 'private/x.txt');
t('tool-check that did not run check-tools.mjs is refused', r.status !== 0, out(r));

// 2. gates stay closed until the earlier phase is logged
w('AGENTS.md', 'Stack: astro-static\n'); w('WORKFLOW.md', '# W\nLane: scratch\nCouncil seats: codex ok, gemini missing\n## Change log\n');
r = run('gate.mjs', 'check', '3'); t('check 3 is closed with nothing logged', r.status === 1 && /GATE CLOSED/.test(out(r)), out(r));
r = run('gate.mjs', 'done', '99'); t('done 99 is refused', r.status !== 0, out(r));
r = run('gate.mjs', 'done', '0'); t('done 0 refused without the tool-check receipt', r.status === 1 && /tool-check/.test(out(r)), out(r));
r = run('gate.mjs', 'guard', 'build'); t('guard build is closed', r.status === 1, out(r));
r = run('gate.mjs', 'guard', 'merge'); t('guard merge is closed', r.status === 1, out(r));

// 3. approval needs his words and a hold is not a yes
r = run('gate.mjs', 'done', '3', '--approved', 'sheet v1', '--approved-quote', "I think I approved it, but don't do anything");
t('a hold in the quote is refused', /hold/.test(out(r)), out(r));

// 4. state pinning
r = run('state.mjs', 'init'); t('state init pins the skill', r.status === 0 && existsSync(join(dir, 'private/project-state.json')), out(r));
const st = JSON.parse(readFileSync(join(dir, 'private/project-state.json'), 'utf8')); st.skillVersion = '0.0.1'; w('private/project-state.json', JSON.stringify(st));
r = run('gate.mjs', 'check', '1'); t('a changed skill version closes the gate', /skill changed/.test(out(r)), out(r));
r = run('state.mjs', 'accept'); r = run('gate.mjs', 'check', '1'); t('accepting the version clears it', !/skill changed/.test(out(r)), out(r));

// 5. lint-tokens reads CRLF DESIGN.md and Tailwind v4 @theme
w('src/styles/t.css', '@theme {\n  --color-ink: #111111;\n}\nbody { color: var(--color-ink); padding: clamp(1rem, 4vw, 3rem); }\n');
w('DESIGN.md', '---\r\ntokens:\r\n  color-ink: "#111111"\r\n---\r\n# Design\r\n'); w('content/site.json', '{}');
r = run('lint-tokens.mjs'); t('lint-tokens handles CRLF, @theme and clamp()', r.status === 0, out(r));
w('src/styles/bad.css', '.a { background: #ff0000; padding: 17px; }\n'); r = run('lint-tokens.mjs'); t('lint-tokens still catches raw hex and off-scale px', r.status === 1 && /raw colour/.test(out(r)) && /off the spacing scale/.test(out(r)), out(r));

// 6. slots: nested arrays
w('schema.json', JSON.stringify({ files: { 'site.json': { slots: { 'services[].title': { type: 'text', required: true, maxWords: 3 }, 'phone': { type: 'phone', required: true } } } } }));
w('content/site.json', JSON.stringify({ services: [{ title: 'Back pain' }, { title: 'one two three four five' }], phone: 'abc' }));
r = run('validate-slots.mjs', '--schema', 'schema.json'); t('validate-slots checks nested items and phone type', r.status === 1 && /over 3 words/.test(out(r)) && /phone/.test(out(r)), out(r));
w('content/site.json', JSON.stringify({ services: [{ title: 'Back pain' }, { title: 'Neck pain' }], phone: '+971 56 132 6973' })); r = run('validate-slots.mjs', '--schema', 'schema.json'); t('validate-slots passes clean content', r.status === 0, out(r));

// 7. honest path works, and home-first limits shape receipts to Home
r = run('run-skill.mjs', 'smart-website', 'lane', '--id', 'lane', '--exec', 'node ' + JSON.stringify(join(S, 'set-lane.mjs')) + ' reference', '--writes', 'private/lane.txt');
t('an honest lane receipt is accepted', r.status === 0, out(r));
w('SITEMAP.json', JSON.stringify({ pages: Array.from({ length: 58 }, (_, i) => ({ slug: i ? '/p' + i : '/' })) })); w('SCOPE.md', 'Scope: home-first\n');
r = run('gate.mjs', 'status'); t('home-first needs 5 receipts at build, not 58+', /6\. Build\s+receipts 0\/5/.test(out(r)), out(r));
w('SCOPE.md', 'Scope: full\n'); r = run('gate.mjs', 'status'); t('full scope needs one shape per page', /6\. Build\s+receipts 0\/63/.test(out(r)), out(r));

// 8. shell-trick receipts, base lane, hold wording
w('scripts/fake-build.mjs', "import { writeFileSync, mkdirSync } from 'node:fs'; mkdirSync('dist', { recursive: true }); writeFileSync('dist/index.html', '<html></html>');");
r = run('run-skill.mjs', 'smart-website', 'build', '--id', 'build', '--exec', 'node scripts/fake-build.mjs', '--writes', 'dist/index.html');
t('an honest build receipt that really wrote dist/index.html is accepted', r.status === 0, out(r));
r = run('run-skill.mjs', 'smart-website', 'lint-tokens', '--id', 'lint-tokens', '--exec', 'node -e "1" # lint-tokens.mjs');
t('a comment naming the script does not fake a lint receipt', r.status !== 0, out(r));
r = run('run-skill.mjs', 'smart-website', 'lint-tokens', '--id', 'lint-tokens', '--exec', 'node ' + JSON.stringify(join(S, 'lint-tokens.mjs')) + ' && echo hi');
t('chained commands do not fake a lint receipt', r.status !== 0, out(r));
w('private/lane.txt', 'template\n'); r = run('gate.mjs', 'status'); t('lane template is treated as base (no style sheet needed)', /3\. Init, look, style sheet, DESIGN.md\s+receipts 0\/1/.test(out(r)), out(r));
w('private/lane.txt', 'reference\n');
r = run('gate.mjs', 'done', '5', '--approved', 'mock v1', '--approved-quote', 'please pause');
t('"pause" is a hold, not a yes', /hold/.test(out(r)), out(r));


// ================= 0.6.0 =================
// Each block shows a case where the new check FAILS when the work was skipped and PASSES when it was done.
// REAL here: every script runs for real in a throwaway project (Playwright renders real pages). SIMULATED: the Gemini binary is a fake script
// that refuses to write files (the real agy/gemini only exists on Hadi's PC), and Codex "ok" is written into tools.json by hand.
const wd = (f, o) => w(f, JSON.stringify(o)); const card = (id, q, opts, ans) => run('cards.mjs', 'record', '--id', id, '--question', q, '--options', opts, '--answer', ans);
const OPTS = 'Yes (Recommended) :: do it | No :: skip it';
rmSync(join(dir, 'private/receipts'), { recursive: true, force: true }); rmSync(join(dir, 'private/phase-log.jsonl'), { force: true }); rmSync(join(dir, 'private/tools.json'), { force: true });

// 9. cards: one question, 2 to 4 options, my pick first, a consequence each
r = card('c1', 'Which one? And which other?', OPTS, 'Yes'); t('a card with two question marks is refused', r.status !== 0 && /ONE question/.test(out(r)), out(r));
r = card('c1', 'Which one?', 'Yes :: do it | No :: skip it', 'Yes'); t('a card without a marked recommended first option is refused', r.status !== 0 && /recommended/.test(out(r)), out(r));
r = card('c1', 'Which one?', 'Only (Recommended) :: x', 'Only'); t('a card with one option is refused', r.status !== 0, out(r));
r = card('c1', 'Which one?', OPTS, 'Yes'); t('a proper card is recorded', r.status === 0, out(r));

// 10. one-question rule on replies and on the command files
const rp = txt => spawnSync('node', [join(S, 'check-reply.mjs')], { input: txt, encoding: 'utf8' });
t('a reply with two questions FAILS the one-question rule', rp('Which look? And which font?').status === 1);
t('a numbered list of questions FAILS', rp('Please tell me:\n1. Which look?\n2. Which font').status === 1);
t('one short question PASSES', rp('Which look do you prefer?').status === 0);
r = spawnSync('node', [join(S, 'check-reply.mjs'), '--lint-commands', join(S, '..', '..', '..', 'commands')], { encoding: 'utf8' }); t('every command file has the card rule and a Questions section', r.status === 0, out(r));

// 11. Gemini unable to run unattended: blocked, ONE fallback card, later receipts show ran_by codex   (SIMULATED binary)
{
  // Gemini is a fake binary that refuses to write files (a shell script, so only where sh exists); on Windows the same state is written by hand. Either way tools.json says gemini blocked and codex ok.
  let tl;
  if (process.platform !== 'win32') {
    w('fakegem.sh', '#!/bin/sh\nif [ "$1" = "--help" ]; then echo "  -p, --prompt   run non-interactively"; echo "  --yolo   auto-approve"; exit 0; fi\necho "Error: permission denied, cannot write files without approval" >&2; exit 1\n'); chmodSync(join(dir, 'fakegem.sh'), 0o755);
    w('fakecodex.sh', '#!/bin/sh\nif [ "$1" = "--version" ]; then echo codex-fake; exit 0; fi\nif [ "$2" = "--help" ]; then echo "  --sandbox  --skip-git-repo-check"; exit 0; fi\ncat >/dev/null; case "$*" in *" - "*|*" -") ;; *) exit 3;; esac\necho "a tiny diff" > probe.patch\nexit 0\n'); chmodSync(join(dir, 'fakecodex.sh'), 0o755);
    r = spawnSync('node', [join(S, 'check-tools.mjs')], { cwd: dir, encoding: 'utf8', env: { ...process.env, SW_GEMINI_BIN: join(dir, 'fakegem.sh'), SW_CODEX_BIN: join(dir, 'fakecodex.sh') } });
    tl = JSON.parse(readFileSync(join(dir, 'private/tools.json'), 'utf8')); t('check-tools records gemini: blocked with the reason', tl.seats.gemini.status === 'blocked' && /permission denied/.test(tl.seats.gemini.reason || ''), JSON.stringify(tl.seats.gemini));
    t('check-tools gives Codex the same unattended write test (fake codex that writes probe.patch: ok)', tl.seats.codex.status === 'ok', JSON.stringify(tl.seats.codex));
  } else { tl = { seats: { gemini: { ok: false, status: 'blocked', reason: 'simulated: permission denied' }, codex: { ok: true, status: 'ok' } } }; wd('private/tools.json', tl); }
  tl.seats.codex = { ok: true, status: 'ok', bin: 'codex', version: 'simulated' }; wd('private/tools.json', tl);
  r = run('gate.mjs', 'done', '0'); t('gate 0 refuses until the fallback card is answered', /fallback card/.test(out(r)), out(r));
  r = run('cards.mjs', 'fallback', '--runner', 'codex'); t('the fallback cannot be recorded without the card', r.status !== 0, out(r));
  card('gemini-fallback', 'Gemini cannot run unattended here, Codex will run the Impeccable pass. OK?', 'Yes, Codex runs it (Recommended) :: Codex runs every Impeccable command | No, Claude runs it :: Claude runs them | Wait :: you fix Gemini first', 'Yes, Codex runs it');
  r = run('cards.mjs', 'fallback', '--runner', 'claude'); t('the chain is Gemini, Codex, Claude: claude is refused while Codex is ok', r.status !== 0 && /codex/.test(out(r)), out(r));
  r = run('cards.mjs', 'fallback', '--runner', 'codex'); t('fallback codex is recorded', r.status === 0, out(r));
  w('PRODUCT.md', 'x'.repeat(300));
  const imp = (id, who, writes) => { run('run-skill.mjs', '--begin', 'impeccable', 'init', '--id', id); w('PRODUCT.md', 'y'.repeat(300 + Math.floor(Math.random() * 50))); return run('run-skill.mjs', 'impeccable', 'init', '--id', id, '--writes', writes || 'PRODUCT.md', ...(who ? ['--ran-by', who] : [])); };
  r = imp('impeccable-init-style', null); t('an Impeccable receipt with no --ran-by is refused', r.status !== 0 && /ran-by/.test(out(r)), out(r));
  r = imp('impeccable-init-style', 'gemini'); t('a receipt that says gemini ran it while gemini is blocked is refused', r.status !== 0 && /blocked/.test(out(r)), out(r));
  r = imp('impeccable-init-style', 'claude'); t('claude running a Gemini command against the recorded codex fallback is refused', r.status !== 0 && /fallback decision says codex/.test(out(r)), out(r));
  r = imp('impeccable-init-style', 'codex'); t('the receipt made by codex is accepted and shows ran_by: codex', r.status === 0 && JSON.parse(readFileSync(join(dir, 'private/receipts', readdirSyncSafe('private/receipts').find(f => /init/.test(f))), 'utf8')).ranBy === 'codex', out(r));
}
function readdirSyncSafe(d) { try { return readdirSync(join(dir, d)); } catch { return []; } }

// 12. stages: delight in phase 3 and overdrive with no card are refused; the pass needs Home built first
r = imp0('impeccable-delight-style'); t('/impeccable delight in phase 3 is refused (wrong stage)', r.status !== 0 && /may not run at stage/.test(out(r)), out(r));
function imp0(id) { const c0 = (id.match(/^impeccable-([a-z]+)-/) || [])[1] || 'x'; run('run-skill.mjs', '--begin', 'impeccable', 'x', '--id', id); w('private/pass/x.patch', 'p'); w('private/pass/x-before.png', 'a'); w('private/pass/x-after.png', 'b'); w(`private/pass/${c0}.json`, '{"visible":true}'); return run('run-skill.mjs', 'impeccable', 'x', '--id', id, '--writes', `private/pass/x.patch,private/pass/x-before.png,private/pass/x-after.png,private/pass/${c0}.json`, '--ran-by', 'codex'); }
r = imp0('impeccable-delight-pass'); t('/impeccable delight before Home exists is refused', r.status !== 0 && /Home built first/.test(out(r)), out(r));
w('private/phase-log.jsonl', JSON.stringify({ event: 'done', phase: 6 }) + '\n');
r = imp0('impeccable-overdrive-pass'); t('/impeccable overdrive with no card is refused', r.status !== 0 && /NOT USED by default/.test(out(r)), out(r));
r = imp0('impeccable-visualize-pass'); t('a NOT USED command (visualize) is refused for local-business sites', r.status !== 0 && /NOT USED/.test(out(r)), out(r));
card('impeccable-overdrive-pass-use', 'The critique says it looks flat. Use overdrive?', 'Use it (Recommended) :: one bold proposal | Skip :: keep the look', 'Use it');
r = imp0('impeccable-overdrive-pass'); t('overdrive passes once a card with Hadi\'s pick exists', r.status === 0, out(r));

// 13. :pass proposes nine patches with before/after pictures and applies nothing; one card per proposal
w('src/a.css', ':root{--space-1:4px}\n');
const NINE = ['typeset', 'layout', 'colorize', 'animate', 'delight', 'distill', 'adapt', 'optimize', 'polish'];
let okAll = true; for (const c of NINE) { run('run-skill.mjs', '--begin', 'impeccable', c, '--id', `impeccable-${c}-pass`); w(`private/pass/${c}.patch`, 'diff --git a b\n'); w(`private/pass/${c}-before.png`, 'a'); w(`private/pass/${c}-after.png`, 'b'); w(`private/pass/${c}.json`, JSON.stringify({ visible: c !== 'optimize' })); const x = run('run-skill.mjs', 'impeccable', c, '--id', `impeccable-${c}-pass`, '--writes', `private/pass/${c}.patch,private/pass/${c}-before.png,private/pass/${c}-after.png,private/pass/${c}.json`, '--ran-by', 'codex'); if (x.status !== 0) { okAll = false; console.log(out(x)); } }
t(':pass produced nine patches with before and after pictures, all receipts accepted', okAll);
run('run-skill.mjs', '--begin', 'impeccable', 'typeset', '--id', 'impeccable-typeset-pass'); w('src/a.css', ':root{--space-1:4px}\nbody{color:red}\n'); w('private/pass/typeset.patch', 'd2'); w('private/pass/typeset-before.png', 'a2'); w('private/pass/typeset-after.png', 'b2'); w('private/pass/typeset.json', '{"visible":true}');
r = run('run-skill.mjs', 'impeccable', 'typeset', '--id', 'impeccable-typeset-pass', '--writes', 'private/pass/typeset.patch,private/pass/typeset-before.png,private/pass/typeset-after.png,private/pass/typeset.json', '--ran-by', 'codex', '--reason', 'selftest');
t('a pass that APPLIED a change to src is refused (propose-only)', r.status !== 0 && /only PROPOSES/.test(out(r)), out(r));
w('src/a.css', ':root{--space-1:4px}\n');
r = run('cards.mjs', 'check-pass'); t('check-pass FAILS while the nine proposals have no decision', r.status === 1 && /no decision for typeset/.test(out(r)), out(r));
r = run('cards.mjs', 'decision', '--cmd', 'typeset', '--decision', 'apply', '--auto'); t('a visible change cannot be waved through with --auto', r.status !== 0 && /visible change|Hadi decides/.test(out(r)), out(r));
r = run('cards.mjs', 'decision', '--cmd', 'optimize', '--decision', 'skip', '--auto'); t('--auto only applies', r.status !== 0, out(r));
r = run('cards.mjs', 'decision', '--cmd', 'optimize', '--decision', 'apply', '--auto'); t('a proposal with no visible difference needs no card (logged in one line)', r.status === 0 && existsSync(join(dir, 'private/pass/auto-log.md')), out(r));
for (const c of NINE.filter(x => x !== 'optimize')) { run('cards.mjs', 'record', '--id', `dec-${c}`, '--cmd', c, '--question', `${c}: apply it?`, '--options', 'Apply it (Recommended) :: change lands | Skip it :: nothing changes', '--answer', c === 'delight' ? 'Skip it' : 'Apply it'); run('cards.mjs', 'decision', '--cmd', c, '--decision', c === 'delight' ? 'skip' : 'apply', '--card', `dec-${c}`); }
card('no-cmd-card', 'delight: apply it?', 'Apply it (Recommended) :: change lands | Skip it :: nothing changes', 'Apply it');
r = run('cards.mjs', 'decision', '--cmd', 'delight', '--decision', 'apply', '--card', 'no-cmd-card'); t('a card recorded without --cmd (no passSig) is refused by decision', r.status !== 0 && /passSig|--cmd/.test(out(r)), out(r));
w('private/pass/delight.patch', 'diff --git a b\nchanged by a re-run\n'); r = run('cards.mjs', 'check-pass'); t('a decision given for an older patch is refused after a re-run (new patch, new answer)', r.status === 1 && /different patch/.test(out(r)), out(r));
r = run('cards.mjs', 'decision', '--cmd', 'delight', '--decision', 'apply', '--card', 'dec-delight'); t('a card shown for an older patch is refused by decision (passSig mismatch, no mtime heuristic)', r.status !== 0 && /different delight patch/.test(out(r)), out(r));
w('private/pass/delight.patch', 'diff --git a b\n');
w('private/pass/delight-after.png', 'changed-picture'); r = run('cards.mjs', 'decision', '--cmd', 'delight', '--decision', 'apply', '--card', 'dec-delight'); t('a card shown for older pictures is refused by decision', r.status !== 0 && /different delight patch/.test(out(r)), out(r)); w('private/pass/delight-after.png', 'b');
r = run('cards.mjs', 'decision', '--cmd', 'polish', '--decision', 'apply', '--card', 'dec-delight'); t('one card cannot answer another proposal (cmd mismatch)', r.status !== 0 && /recorded for delight|one card per proposal/.test(out(r)), out(r));
r = run('cards.mjs', 'check-pass'); t('check-pass PASSES once every proposal has its card and decision (applied and skipped are recorded)', r.status === 0 && /delight=skip/.test(out(r)), out(r));
r = run('cards.mjs', 'decision', '--cmd', 'typeset', '--decision', 'skip', '--card', 'dec-typeset'); t('Codex blocker: a card answered "Apply it" cannot be logged as skip (the decision must follow the answer)', r.status !== 0 && /cannot be "skip"/.test(out(r)), out(r));
card('dec-skip-x', 'colorize: apply it?', 'Apply it (Recommended) :: change lands | Skip it :: nothing changes', 'Skip it');
w('private/pass/typeset.patch', 'diff --git a b\nnewer typeset proposal\n'); r = run('cards.mjs', 'record', '--id', 'dec-typeset', '--cmd', 'typeset', '--question', 'typeset: apply it?', '--options', 'Apply it (Recommended) :: change lands | Skip it :: nothing changes', '--answer', 'Apply it'); t('Codex blocker: an answered pass card cannot be re-bound to a newer patch', r.status !== 0 && /never re-bound/.test(out(r)), out(r)); w('private/pass/typeset.patch', 'diff --git a b\n');
r = run('cards.mjs', 'record', '--id', 'dec-typeset', '--question', 'typeset: apply it?', '--options', 'Apply it (Recommended) :: change lands | Skip it :: nothing changes', '--answer', 'Apply it'); t('Codex blocker: re-recording an answered pass card without --cmd (dropping the patch binding) is refused', r.status !== 0 && /already answered/.test(out(r)), out(r));
r = run('cards.mjs', 'record', '--id', 'dec-typeset', '--cmd', 'typeset', '--question', 'typeset: apply it?', '--options', 'Apply it (Recommended) :: change lands | Skip it :: nothing changes', '--answer', 'Skip it'); t('Codex blocker: replacing an answered Apply with Skip on the same card and patch is refused', r.status !== 0 && /already answered/.test(out(r)), out(r));
{ const ap = join(dir, 'apply-fix'); mkdirSync(join(ap, 'private/pass'), { recursive: true }); mkdirSync(join(ap, 'src'), { recursive: true });
  const runA = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: ap, encoding: 'utf8' });
  writeFileSync(join(ap, 'src/a.css'), 'a{color:red}\n'); writeFileSync(join(ap, 'private/pass/typeset.patch'), 'diff --git a/src/a.css b/src/a.css\n--- a/src/a.css\n+++ b/src/a.css\n@@ -1 +1 @@\n-a{color:red}\n+a{color:blue}\n');
  let xa = runA('cards.mjs', 'apply', '--cmd', 'typeset'); t('Codex blocker: cards.mjs apply refuses a patch that has no recorded apply decision', xa.status !== 0 && /no recorded decision/.test(out(xa)), out(xa));
  runA('cards.mjs', 'record', '--id', 'ap-typeset', '--cmd', 'typeset', '--question', 'typeset: apply it?', '--options', 'Apply it (Recommended) :: change lands | Skip it :: nothing changes', '--answer', 'Apply it', '--quote', 'yes do it');
  runA('cards.mjs', 'decision', '--cmd', 'typeset', '--decision', 'apply', '--card', 'ap-typeset');
  xa = runA('cards.mjs', 'apply', '--cmd', 'typeset'); const apj = existsSync(join(ap, 'private/pass/applied.json')) ? JSON.parse(readFileSync(join(ap, 'private/pass/applied.json'), 'utf8')) : null;
  t('Codex blocker: an approved pass patch is applied by cards.mjs apply and its file hash is recorded as a writer', xa.status === 0 && /color:blue/.test(readFileSync(join(ap, 'src/a.css'), 'utf8')) && apj && apj.applied[0].files[0].path === 'src/a.css' && /^[0-9a-f]{64}$/.test(apj.applied[0].files[0].sha256), out(xa));
  writeFileSync(join(ap, 'private/pass/layout.patch'), '');
  runA('cards.mjs', 'record', '--id', 'ap-layout', '--cmd', 'layout', '--question', 'layout: apply it?', '--options', 'Apply it (Recommended) :: change lands | Skip it :: nothing changes', '--answer', 'Apply it', '--quote', 'ok');
  runA('cards.mjs', 'decision', '--cmd', 'layout', '--decision', 'apply', '--card', 'ap-layout');
  xa = runA('cards.mjs', 'apply', '--cmd', 'layout'); t('Codex blocker: an approved but EMPTY proposal is a successful no-op (no git apply failure)', xa.status === 0 && /empty/.test(out(xa)), out(xa)); }
{ const sf = join(dir, 'sf-answer'); mkdirSync(join(sf, 'private/cards'), { recursive: true }); const runS = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: sf, encoding: 'utf8' });
  runS('cards.mjs', 'record', '--id', 'sf-x', '--question', 'Keep sibling look?', '--options', 'Keep as sibling site (Recommended) :: same brand | Switch direction :: new look', '--answer', 'Switch direction', '--quote', 'switch it');
  const xs = runS('cards.mjs', 'same-family', '--card', 'sf-x', '--reason', 'testing'); t('Codex blocker: a "Switch direction" answer cannot become a same-family waiver', xs.status !== 0, out(xs)); }
// 14. brief check: padel and open Sundays in a page the brief does not support
w('content/site.json', '{}');
w('docs/CLIENT-BRIEF.md', '### Q: Hours?\nMon-Fri 9am-6pm, Saturday 10am-2pm. Closed Sunday.\n### Q: Fees?\nFirst visit AED 650. Sessions last 45 minutes.\n### Q: Sports?\nI treat runners and footballers. Phone +971 56 132 6973.\n');
w('content/home.json', JSON.stringify({ hero: { t: 'Open Sundays 9am-5pm. We treat padel players. Saturday 10am-2pm. AED 650.' } }));
r = run('check-brief.mjs', '--src', 'content', '--stage', 'mock'); t('check-brief FAILS and names padel and open Sundays', r.status === 1 && /padel/.test(out(r)) && /open sundays/i.test(out(r)), out(r));
w('content/home.json', JSON.stringify({ hero: { t: 'Open Monday to Friday 9am-6pm. Saturday 10am-2pm. First visit AED 650, 45 minutes. We treat runners and footballers.' } }));
r = run('check-brief.mjs', '--src', 'content', '--stage', 'mock'); t('check-brief PASSES when every claim is the client\'s own', r.status === 0, out(r));
w('content/home.json', JSON.stringify({ hero: { t: 'We cure back pain. The best clinic. Guaranteed results.' } })); r = run('check-brief.mjs', '--src', 'content', '--stage', 'mock'); t('outcome promises and unearned superlatives fail', r.status === 1 && /outcome promise/.test(out(r)) && /superlative/.test(out(r)), out(r));
w('content/home.json', JSON.stringify({ hero: { t: 'Hours Mon-Fri 9am-6pm.' } })); r = run('check-brief.mjs', '--coverage', '--src', 'content', '--stage', 'coverage'); t('coverage FAILS when a fact the client gave (the fee) is on no page', r.status === 1 && /650/.test(out(r)), out(r));

// 15. a client form cut off mid-sentence: the last line is printed and the gate refuses
w('docs/CLIENT-BRIEF.md', '### Q: Hours?\nMon-Fri 9am-6pm, Saturday 10am-2pm. Closed Sunday and the clinic is also open on public holidays when the doc is\n'); w('brief.md', '# Brief\n## business\n- Mon-Fri 9am-6pm hours at the clinic [src: L2]\n');
r = run('check-brief.mjs', '--form'); t('a form cut off mid-sentence: the last line is printed and the check fails', r.status === 1 && /Last line received/.test(out(r)) && /cut off/.test(out(r)) && /end of the form/.test(out(r)), out(r));
w('docs/CLIENT-BRIEF.md', '### Q: Hours?\nMon-Fri 9am-6pm, Saturday 10am-2pm. Closed Sunday and the clinic is also open on public holidays.\n### Q: Fees?\n\n'); r = run('check-brief.mjs', '--form'); t('a form question with no answer and no "Not answered" fails', r.status === 1 && /Fees/.test(out(r)), out(r));
w('docs/CLIENT-BRIEF.md', '### Q: Hours?\nMon-Fri 9am-6pm, Saturday 10am-2pm. Closed Sunday and the clinic is also open on public holidays, and the doctor sees patients by appointment only so please book ahead.\n### Q: Fees?\nNot answered\n');
card('brief-end', 'Is this the end of the form?', 'Yes, that is the end (Recommended) :: the brief is complete | No, more is coming :: I will wait', 'No, more is coming'); r = run('check-brief.mjs', '--form'); t('the end-of-form card answered "more is coming" refuses the gate', r.status === 1 && /more of the form/.test(out(r)), out(r));
w('brief.md', '# Brief\n## business\n- Mon-Fri 9am-6pm hours at the clinic\n'); card('brief-end', 'Is this the end of the form?', 'Yes, that is the end (Recommended) :: the brief is complete | No, more is coming :: I will wait', 'Yes, that is the end'); r = run('check-brief.mjs', '--form'); t('a brief.md fact with no source tag fails', r.status === 1 && /no source tag/.test(out(r)), out(r));
w('brief.md', '# Brief\n## business\n- Mon-Fri 9am-6pm hours at the clinic [src: L2]\n- Sessions in the old town clinic on Sundays [ASSUMED]\n'); r = run('check-brief.mjs', '--form'); t('a complete form, end card yes, every fact tagged: PASSES and lists ASSUMED for the handoff', r.status === 0 && /1 ASSUMED/.test(out(r)), out(r));

// 16. content completeness
w('content/home.json', JSON.stringify({ hero: { t: 'Welcome.' } })); r = run('check-content.mjs', '--src', 'content'); t('content check FAILS when who, what, proof and where are missing', r.status === 1 && /missing: who\/name/.test(out(r)) && /missing: where\/address/.test(out(r)), out(r));
w('private/content-na.json', JSON.stringify(Object.fromEntries(['who/name', 'who/credentials', 'who/years', 'who/story', 'who/photo', 'who/different', 'what/services', 'what/visit', 'what/for-whom', 'what/duration', 'what/cost', 'what/bring', 'proof/reviews', 'proof/rating', 'proof/associations', 'reach/cta', 'reach/phone', 'reach/whatsapp', 'reach/hours', 'reach/response-time', 'reach/parking-arrival', 'where/address', 'where/map', 'where/directions', 'where/landmarks', 'where/area-served', 'questions/faq', 'questions/payment', 'questions/insurance', 'questions/first-visit-steps', 'legal/privacy', 'legal/terms', 'legal/regulator'].map(k => [k, 'client left it out, Hadi agreed by card']))));
r = run('check-content.mjs', '--src', 'content'); t('content check PASSES when every row is found or marked not applicable with a reason', r.status === 0, out(r));
wd('SECTION-MAP.json', { routes: { home: [{ section_id: 'a', headline: 'Why us', visitor_question: 'book' }, { section_id: 'b', headline: 'Why us', visitor_question: 'what' }] } }); r = run('check-content.mjs', '--src', 'content'); t('structure rule FAILS: a repeated section and a wrong order', r.status === 1 && /repeats/.test(out(r)) && /order is what, trust, cost, book/.test(out(r)), out(r));

// 17. links: a link to a page not in SITEMAP.json, a page not built yet, an old route in the build
wd('SITEMAP.json', { pages: [{ slug: '/' }, { slug: '/services' }] }); w('AGENTS.md', 'Stack: astro-static\nBuild output: dist\n');
w('dist/index.html', '<a href="/services">S</a><a href="/old-page/">Old</a>'); w('dist/old-page/index.html', 'x');
r = run('check-links.mjs'); t('check-links FAILS: a link and a built route that are not in SITEMAP.json', r.status === 1 && /old-page/.test(out(r)), out(r));
rmSync(join(dir, 'dist/old-page'), { recursive: true }); w('dist/index.html', '<a href="/services">S</a>'); r = run('check-links.mjs'); t('check-links FAILS: a sitemap page that is not built yet is linked', r.status === 1 && /not built yet/.test(out(r)), out(r));
w('dist/services/index.html', 'x'); w('dist/index.html', '<a href="#top">Top</a><a href="tel:+9715">Call</a>'); r = run('check-links.mjs'); t('check-links PASSES when every link is a built page in SITEMAP.json', r.status === 0, out(r));

// 18. The main CTA floats at all times, label read from the project, real Chromium at 1440 and 390 (skipped with a notice if Playwright is not installed)
{
  const pw = spawnSync('node', ['-e', "require('playwright')"], { cwd: dir, encoding: 'utf8' });
  if (pw.status !== 0) console.log('SKIP  sticky CTA check (playwright is not installed here)');
  else {
    // good: sticky header on desktop, fixed bottom bar on the phone. nobar: phone has no bar. late: the CTA only appears after scrolling past the hero. other: label is different.
    const page = (bar, late, label = 'Book now') => `<html><head><meta name=viewport content="width=device-width"><style>body{margin:0;font:16px sans-serif}.btn{display:inline-block;padding:12px 16px}header{position:sticky;top:0;background:#fff;padding:8px}.bar{display:none}${late ? '.bar{display:none!important}' : ''}@media(max-width:600px){header .btn{display:none}${bar ? '.bar{display:block;position:fixed;bottom:0;left:0;right:0;background:#111;padding:12px}' : ''}}</style></head><body><header><a class="btn" href="#">${label}</a></header><div style="height:3000px">text</div>${bar ? '<div class="bar"><a class="btn" href="#">' + label + '</a></div>' : ''}</body></html>`;
    const lateBar = `<html><head><meta name=viewport content="width=device-width"><style>body{margin:0}.btn{display:inline-block;padding:12px 16px}.bar{position:fixed;bottom:0;left:0;right:0;background:#111;padding:12px;display:none}</style></head><body><div style="height:3000px">hero</div><div class=bar id=b><a href="#">Book now</a></div><script>addEventListener('scroll',()=>{b.style.display=scrollY>900?'block':'none'})</script></body></html>`;
    w('good.html', page(true)); w('nobar.html', page(false)); w('quote.html', page(true, false, 'Get a quote')); w('late.html', lateBar);
    r = run('check-buttons.mjs', '--url', 'file://' + join(dir, 'good.html'), '--cta', 'Book now'); t('CTA sticky header (desktop) and bar (phone): PASSES', r.status === 0, out(r));
    r = run('check-buttons.mjs', '--url', 'file://' + join(dir, 'good.html')); t('no CTA label recorded anywhere: FAILS and says so', r.status === 1 && /no CTA label/.test(out(r)), out(r));
    w('private/REQUIRED-SECTIONS.md', 'Sticky CTA: Get a quote\nDirections: n/a - no address\nSigned off: yes\n');
    r = run('check-buttons.mjs', '--url', 'file://' + join(dir, 'quote.html')); t('the label is read from REQUIRED-SECTIONS.md ("Get a quote" works, nothing is built in)', r.status === 0 && /Get a quote/.test(out(r)), out(r));
    r = run('check-buttons.mjs', '--url', 'file://' + join(dir, 'good.html')); t('a site whose CTA says Book now fails when the project CTA is Get a quote', r.status === 1, out(r));
    r = run('check-buttons.mjs', '--url', 'file://' + join(dir, 'nobar.html'), '--cta', 'Book now'); t('remove the phone bar: FAILS at 390 only', r.status === 1 && /390px/.test(out(r)) && !/1440px/.test(out(r)), out(r));
    r = run('check-buttons.mjs', '--url', 'file://' + join(dir, 'late.html'), '--cta', 'Book now'); t('a CTA that only appears after the hero is FAILS at the top of the page', r.status === 1 && /top/.test(out(r)), out(r));
{ const pin = '<a aria-label="Directions" href="https://maps.google.com/?q=x" style="display:inline-block;width:40px;height:40px;border-radius:50%">P</a>'; const dp = (foot) => `<html><body><header style="position:sticky;top:0"><a class=btn style="display:inline-block;padding:12px 16px" href=#>Book now</a></header><section id=contact>${pin}</section><div style="height:2000px"></div>${foot ? '<footer>' + pin + '</footer>' : ''}<div class=phone-bar style="position:fixed;bottom:0;right:0">${pin}</div></body></html>`; w('dir-ok.html', dp(true)); w('dir-nofooter.html', dp(false));
      r = run('check-buttons.mjs', '--url', 'file://' + join(dir, 'dir-ok.html'), '--directions', '--cta', 'Book now'); t('Directions pin in footer, contact block and phone bar: PASSES', r.status === 0, out(r)); r = run('check-buttons.mjs', '--url', 'file://' + join(dir, 'dir-nofooter.html'), '--directions', '--cta', 'Book now'); t('Directions pin missing from the footer: FAILS', r.status === 1 && /footer/.test(out(r)), out(r)); }
    w('WORKFLOW.md', '# W\nException: sticky-cta 390 - Hadi kept the phone calm, the bar does the job\n'); r = run('check-buttons.mjs', '--url', 'file://' + join(dir, 'nobar.html'), '--cta', 'Book now'); t('a written exception in WORKFLOW.md no longer skips the CTA check (it must float at all times)', r.status === 1 && /390px/.test(out(r)), out(r));
    w('static.html', '<html><body style="margin:0"><a class=btn href="#">Book now</a><div style="height:3000px">text</div></body></html>'); r = run('check-buttons.mjs', '--url', 'file://' + join(dir, 'static.html'), '--cta', 'Book now'); t('a CTA that scrolls away with the page (not fixed or sticky) FAILS', r.status === 1 && /quarter|middle|bottom/.test(out(r)), out(r));
    r = run('check-buttons.mjs', '--url', 'file://' + join(dir, 'good.html'), '--cta', 'Book now', '--no-sticky'); t('--no-sticky is not an off switch any more', r.status === 0, out(r));
  }
}

// 19. lint-tokens: a button that differs from the style sheet, and text on a light accent
w('DESIGN.md', '---\ntokens:\n  accent: "#ffd000"\n  button-radius: "8px"\n---\n'); w('src/styles/b.css', ':root{--accent:#ffd000;--ink:#111;--button-radius:8px}\n.btn{border-radius:12px;background:var(--accent);color:var(--paper)}\n'); rmSync(join(dir, 'src/a.css'), { force: true }); rmSync(join(dir, 'src/styles/bad.css'), { force: true }); rmSync(join(dir, 'src/styles/t.css'), { force: true });
r = run('lint-tokens.mjs'); t('lint-tokens FAILS on a button style that differs from the style sheet and on light-accent text without dark ink', r.status === 1 && /style sheet says 8px/.test(out(r)) && /without the dark ink token/.test(out(r)), out(r));

// 20. already-supported gates (older project) and the next command
{ const stp = JSON.parse(readFileSync(join(dir, 'private/project-state.json'), 'utf8')); stp.skillVersion = '9.9.9'; wd('private/project-state.json', stp); r = run('gate.mjs', 'done', '0', '--backfill', 'old project', '--predates', '0.6.0'); t('--predates is refused on a project pinned on a NEWER skill (cannot skip a rule on a new project)', r.status === 1 && /not older/.test(out(r)), out(r)); stp.skillVersion = '0.5.1'; wd('private/project-state.json', stp); stp.accepted = [...(stp.accepted || [])]; r = run('gate.mjs', 'done', '0', '--backfill', 'old project', '--predates', '0.6.0'); t('--predates is accepted on a project that started on 0.5.1, and status shows it once', r.status === 0 && /DONE\*/.test(out(run('gate.mjs', 'status'))), out(r)); }
r = run('gate.mjs', 'pages-open', '--approved-quote', 'yes', '--feedback', 'none yet'); t('pages-open is refused until Home (gate 9) is done', r.status === 1 && /gate 9/.test(out(r)), out(r));
t('pages-open reads its first flag (the quote is not lost)', !/needs Hadi's own words/.test(out(r)), out(r));
r = run('state.mjs', 'show'); t('/smart-website with no argument: state show names the next command', /Next command: \/smart-website:/.test(out(r)), out(r));

// 21. the export is built from a clean checkout of HEAD into private/export/, and checks are tied to its digest
{
  const ed = join(dir, 'exp'); mkdirSync(join(ed, 'src'), { recursive: true }); mkdirSync(join(ed, '.smart-website'), { recursive: true });
  writeFileSync(join(ed, 'AGENTS.md'), 'Stack: astro-static\n');
  writeFileSync(join(ed, 'package.json'), JSON.stringify({ name: 'exp', scripts: { prebuild: 'node .smart-website/guard.mjs', build: 'node build.mjs' } }));
  writeFileSync(join(ed, '.smart-website/guard.mjs'), 'process.exit(process.env.CI ? 0 : 1);\n');
  writeFileSync(join(ed, 'build.mjs'), "import { cpSync, mkdirSync } from 'node:fs'; mkdirSync('dist', { recursive: true }); cpSync('src/index.html', 'dist/index.html');\n");
  writeFileSync(join(ed, 'src/index.html'), '<html>v1</html>');
  writeFileSync(join(ed, '.gitignore'), 'dist\nprivate\n');
  const ex2 = (...a) => spawnSync('node', [join(S, 'export-site.mjs'), ...a], { cwd: ed, encoding: 'utf8' });
  const g2 = (...a) => spawnSync('git', a, { cwd: ed, encoding: 'utf8' });
  let x = ex2(); t('export refuses when not a git repo (cannot build clean checkout of HEAD)', x.status === 1 && /not a git repository/.test(out(x)), out(x));
  x = ex2('--verify'); t('export --verify refuses when no export was cut', x.status === 1, out(x));
  if (g2('init', '-q').status === 0) {
    g2('config', 'user.email', 'a@b.c'); g2('config', 'user.name', 'a'); g2('add', '-A'); g2('commit', '-q', '-m', 'v1');
    writeFileSync(join(ed, 'src/index.html'), '<html>dirty</html>');
    x = ex2(); t('an export is refused while the source is not committed', x.status === 1 && /not committed/.test(out(x)), out(x));
    writeFileSync(join(ed, 'src/index.html'), '<html>v1</html>');
    mkdirSync(join(ed, 'dist'), { recursive: true }); writeFileSync(join(ed, 'dist/index.html'), '<html>STALE-DIST</html>');
    x = ex2();
    const rec1 = existsSync(join(ed, 'private/EXPORT.json')) ? JSON.parse(readFileSync(join(ed, 'private/EXPORT.json'), 'utf8')) : null;
    t('export-site builds from clean HEAD into private/export/ (ignores stale dist/) and records 64-char digest + commit', x.status === 0 && rec1 && rec1.digest.length === 64 && rec1.commit.length === 40 && rec1.exportDir === 'private/export' && readFileSync(join(ed, 'private/export/index.html'), 'utf8') === '<html>v1</html>', out(x));
    writeFileSync(join(ed, 'dist/index.html'), '<html>TAMPERED-DIST</html>');
    x = ex2('--verify'); t('export --verify compares against private/export/ (dist/ edits do not affect verified artifact)', x.status === 0, out(x));
    x = ex2('--record-checks', '--check', 'checker=pass', '--check', 'lighthouse=pass', '--check', 'leftoverSweep=pass', '--check', 'localSearch=pass', '--check', 'contactRoute=pass');
    const rec1c = JSON.parse(readFileSync(join(ed, 'private/EXPORT.json'), 'utf8'));
    t('--record-checks ties each check result to the current export digest', x.status === 0 && rec1c.checks.checker && rec1c.checks.checker.status === 'pass' && rec1c.checks.checker.digest === rec1.digest, out(x));
    x = ex2('--record-checks', '--check', 'fakeCheck=pass', '--digest', '0'.repeat(64));
    const rec1ign = JSON.parse(readFileSync(join(ed, 'private/EXPORT.json'), 'utf8'));
    t('a check recorded for another digest is ignored', x.status === 0 && !rec1ign.checks.fakeCheck && /ignored for another digest/.test(out(x)), out(x));
    writeFileSync(join(ed, 'private/export/index.html'), '<html>TAMPERED-ARTIFACT</html>');
    x = ex2('--verify'); t('tampering with private/export/ FAILS export --verify', x.status === 1 && /not the export/.test(out(x)), out(x));
    const rgTamper = spawnSync('node', [join(S, 'gate.mjs'), 'export-check'], { cwd: ed, encoding: 'utf8' });
    t('gate export-check FAILS when private/export/ is tampered', rgTamper.status === 1 && /private\/export/.test(out(rgTamper)), out(rgTamper));
    writeFileSync(join(ed, 'src/index.html'), '<html>v2</html>'); g2('commit', '-qam', 'v2');
    x = ex2('--verify'); t('a new code commit after the export FAILS --verify', x.status === 1 && /HEAD is/.test(out(x)), out(x));
    x = ex2();
    const rec2 = JSON.parse(readFileSync(join(ed, 'private/EXPORT.json'), 'utf8'));
    t('re-cutting on a new commit builds v2 into private/export/ and clears checks from the old digest', x.status === 0 && rec2.digest !== rec1.digest && readFileSync(join(ed, 'private/export/index.html'), 'utf8') === '<html>v2</html>' && !rec2.checks.checker, out(x));
    // Cheat: inject a check with the OLD digest (or plain string) into EXPORT.json -> gate 8 must reject it
    rec2.checks = { checker: { status: 'pass', digest: rec1.digest }, leftoverSweep: 'pass', localSearch: { status: 'pass', digest: rec2.digest }, lighthouse: { status: 'pass', digest: rec2.digest }, contactRoute: { status: 'pass', digest: rec2.digest } };
    writeFileSync(join(ed, 'private/EXPORT.json'), JSON.stringify(rec2, null, 2));
    const g8 = spawnSync('node', [join(S, 'gate.mjs'), 'done', '8'], { cwd: ed, encoding: 'utf8' });
    t('gate 8 rejects checks tied to another digest or missing a digest', g8.status === 1 && /checks\.checker/.test(out(g8)) && /checks\.leftoverSweep/.test(out(g8)) && !/checks\.lighthouse/.test(out(g8)), out(g8));
    const rg2 = spawnSync('node', [join(S, 'gate.mjs'), 'export-check'], { cwd: ed, encoding: 'utf8' });
    t('a fresh export of the checked-out commit still refuses release without Hadi\'s logged approval of it', rg2.status === 1 && /approval of an export is not logged/.test(out(rg2)) && !/changed after|HEAD is/.test(out(rg2)), out(rg2));
    writeFileSync(join(ed, 'HANDOFF.md'), 'h'); g2('add', 'HANDOFF.md'); g2('commit', '-qm', 'handoff');
    const v1 = ex2('--verify'); t('a commit that only adds the hand-off paper does not break the export (sameShip)', v1.status === 0, out(v1));
    writeFileSync(join(ed, 'src/index.html'), '<html>v3</html>'); g2('commit', '-qam', 'code');
    const v2 = ex2('--verify'); t('but a commit that changes code does', v2.status === 1, out(v2));
  }
}

// 22. run-impeccable.mjs: :pass runs in a THROWAWAY checkout, the project is untouched, built-output text/attrs/CSS diffing (needs Playwright; fake runner)
{
  const pw2 = spawnSync('node', ['-e', "require('playwright')"], { cwd: dir, encoding: 'utf8' });
  if (pw2.status !== 0) console.log('SKIP  run-impeccable (playwright is not installed here)');
  else {
    const pd = join(dir, 'passproj'); mkdirSync(join(pd, 'src'), { recursive: true }); mkdirSync(join(pd, 'private'), { recursive: true });
    writeFileSync(join(pd, 'package.json'), JSON.stringify({ name: 'p', scripts: { build: 'node build.mjs', prebuild: 'node .smart-website/guard.mjs' } })); mkdirSync(join(pd, '.smart-website'), { recursive: true }); writeFileSync(join(pd, '.smart-website/guard.mjs'), 'process.exit(process.env.CI ? 0 : 1);\n');
    writeFileSync(join(pd, 'build.mjs'), "import { cpSync, mkdirSync, existsSync } from 'node:fs'; mkdirSync('dist/_astro', { recursive: true }); cpSync('src/index.html', 'dist/index.html'); if (existsSync('src/style.css')) cpSync('src/style.css', 'dist/_astro/site.1234abcd.css');\n");
    writeFileSync(join(pd, 'src/style.css'), '/* base */ body { margin: 0; } .only-mobile { display: none; } @media (max-width: 600px) { .only-mobile { display: block; } }\n');
    writeFileSync(join(pd, 'src/index.html'), '<html><head><link rel="stylesheet" href="/_astro/site.1234abcd.css"></head><body>\n<h1 style="color:#111">Hello</h1>\n<a href="/contact" aria-label="Contact us" title="Reach out">Call</a>\n<span class="only-mobile">Mobile line</span>\n<!-- note -->\n</body></html>');
    writeFileSync(join(pd, 'AGENTS.md'), 'Stack: astro-static\n');
    writeFileSync(join(pd, 'fake-runner.mjs'), "import { readFileSync, writeFileSync } from 'node:fs'; const p = readFileSync(process.argv[2], 'utf8'); const f = 'src/index.html'; let h = readFileSync(f, 'utf8'); if (/\\/impeccable typeset/.test(p)) h = h.replace('#111', '#c00'); else h = h.replace('<!-- note -->', '<!-- note 2 -->'); writeFileSync(f, h);\n");
    writeFileSync(join(pd, 'private/tools.json'), JSON.stringify({ seats: { gemini: { ok: true, status: 'ok' }, codex: { ok: true, status: 'ok' } } })); writeFileSync(join(pd, 'private/phase-log.jsonl'), JSON.stringify({ event: 'done', phase: 6 }) + '\n');
    const before = readFileSync(join(pd, 'src/index.html'), 'utf8');
    const ri = (...a) => spawnSync('node', [join(S, 'run-impeccable.mjs'), ...a], { cwd: pd, encoding: 'utf8', timeout: 240000, env: { ...process.env, SW_SELFTEST: '1', SW_RUNNER_CMD: JSON.stringify(['node', join(pd, 'fake-runner.mjs')]) } });
    let x = ri('--cmd', 'delight', '--stage', 'style'); t('run-impeccable refuses a command at a stage it may not run at', x.status !== 0 && /may not run at stage/.test(out(x)), out(x));
    x = ri('--cmd', 'typeset', '--stage', 'pass'); t('a pass runs in a throwaway copy and makes a receipt (ran by the recorded runner)', x.status === 0 && /receipt \d+: impeccable-typeset-pass ok/.test(out(x)), out(x));
    t('the project source is NOT changed by a pass (propose-only)', readFileSync(join(pd, 'src/index.html'), 'utf8') === before);
    const mt = JSON.parse(readFileSync(join(pd, 'private/pass/typeset.json'), 'utf8')); t('a colour change shows in the pictures, so it needs a card (with textChanged/attrsChanged/cssChanged fields)', mt.visible === true && mt.samePictures === false && typeof mt.textChanged === 'boolean' && typeof mt.attrsChanged === 'boolean' && typeof mt.cssChanged === 'boolean' && /#c00/.test(readFileSync(join(pd, 'private/pass/typeset.patch'), 'utf8')), JSON.stringify(mt));
    const rc = JSON.parse(readFileSync(join(pd, 'private/receipts', readdirSync(join(pd, 'private/receipts')).filter(f => /typeset/.test(f)).pop()), 'utf8')); t('the receipt says the script, not the agent, named the runner', rc.ranBy === 'gemini', JSON.stringify(rc.ranBy));
    {
      const fr = join(pd, 'fake-runner.mjs'); const keep = readFileSync(fr, 'utf8');
      // 1) CSS hover change in external stylesheet -> cssChanged: true, visible: true even when screenshots are identical
      writeFileSync(fr, "import { readFileSync, writeFileSync } from 'node:fs'; writeFileSync('src/style.css', readFileSync('src/style.css', 'utf8') + 'a:hover { color: red; }\\n');\n");
      const xa = ri('--cmd', 'animate', '--stage', 'pass'); const ma = JSON.parse(readFileSync(join(pd, 'private/pass/animate.json'), 'utf8'));
      t('a hover CSS rule change the still pictures cannot show sets cssChanged:true and gets a card', xa.status === 0 && ma.samePictures === true && ma.cssChanged === true && ma.visible === true, JSON.stringify(ma));
      // 2) Link href / aria-label attribute change (visually identical) -> attrsChanged: true, visible: true
      writeFileSync(fr, "import { readFileSync, writeFileSync } from 'node:fs'; writeFileSync('src/index.html', readFileSync('src/index.html', 'utf8').replace('href=\"/contact\"', 'href=\"/book\"').replace('aria-label=\"Contact us\"', 'aria-label=\"Book now\"'));\n");
      const xl = ri('--cmd', 'layout', '--stage', 'pass'); const ml = JSON.parse(readFileSync(join(pd, 'private/pass/layout.json'), 'utf8'));
      t('a link href / aria-* attribute change with identical pictures sets attrsChanged:true and gets a card', xl.status === 0 && ml.samePictures === true && ml.attrsChanged === true && ml.visible === true, JSON.stringify(ml));
      // 2b) Codex blocker: a changed form action, or a changed script, with identical pictures and text still needs a card
      writeFileSync(fr, "import { readFileSync, writeFileSync } from 'node:fs'; writeFileSync('src/index.html', readFileSync('src/index.html', 'utf8').replace('<!-- note -->', '<form action=\"/send\" style=\"display:none\"></form>'));\n");
      ri('--cmd', 'adapt', '--stage', 'pass'); const mfa = JSON.parse(readFileSync(join(pd, 'private/pass/adapt.json'), 'utf8'));
      t('Codex blocker: a hidden form action change with identical pictures sets attrsChanged:true and gets a card', mfa.attrsChanged === true && mfa.visible === true, JSON.stringify(mfa));
      writeFileSync(fr, "import { readFileSync, writeFileSync } from 'node:fs'; writeFileSync('src/index.html', readFileSync('src/index.html', 'utf8').replace('<!-- note -->', '<script>window.__x = 1</script>'));\n");
      ri('--cmd', 'polish', '--stage', 'pass'); const mjs = JSON.parse(readFileSync(join(pd, 'private/pass/polish.json'), 'utf8'));
      t('Codex blocker: a changed or added script with identical pictures sets attrsChanged:true and gets a card', mjs.attrsChanged === true && mjs.visible === true, JSON.stringify(mjs));
      // 3) Visible text change -> textChanged: true, touchesContent: true, visible: true
      writeFileSync(fr, "import { readFileSync, writeFileSync } from 'node:fs'; writeFileSync('src/index.html', readFileSync('src/index.html', 'utf8').replace('Hello', 'Hello there'));\n");
      ri('--cmd', 'distill', '--stage', 'pass'); const md = JSON.parse(readFileSync(join(pd, 'private/pass/distill.json'), 'utf8'));
      t('a words change in a page file sets textChanged:true and needs a card', md.textChanged === true && md.touchesContent === true && md.visible === true, JSON.stringify(md));
      // 4) Comment-only HTML + CSS comment/whitespace change -> all three false, visible: false
      writeFileSync(fr, "import { readFileSync, writeFileSync } from 'node:fs'; writeFileSync('src/index.html', readFileSync('src/index.html', 'utf8').replace('<!-- note -->', '<!-- note 2 -->')); writeFileSync('src/style.css', readFileSync('src/style.css', 'utf8').replace('/* base */', '/* base 2 */'));\n");
      const xo = ri('--cmd', 'optimize', '--stage', 'pass'); const mo = JSON.parse(readFileSync(join(pd, 'private/pass/optimize.json'), 'utf8'));
      t('a comment-only HTML/CSS change sets textChanged/attrsChanged/cssChanged false and visible:false', xo.status === 0 && mo.visible === false && mo.samePictures === true && mo.textChanged === false && mo.attrsChanged === false && mo.cssChanged === false, JSON.stringify(mo));
      writeFileSync(fr, keep);
    }
    x = ri('--cmd', 'typeset', '--stage', 'pass'); t('re-running a command that already has a proposal needs --reason (nothing is overwritten first)', x.status !== 0 && /--reason/.test(out(x)), out(x));
    x = spawnSync('node', [join(S, 'cards.mjs'), 'decision', '--cmd', 'optimize', '--decision', 'apply', '--auto'], { cwd: pd, encoding: 'utf8' }); t('and --auto logs it in one line', x.status === 0 && existsSync(join(pd, 'private/pass/auto-log.md')), out(x));
    writeFileSync(join(pd, 'private/tools.json'), JSON.stringify({ seats: { gemini: { ok: false, status: 'blocked', reason: 'x' }, codex: { ok: true, status: 'ok' } } })); x = ri('--cmd', 'typeset', '--stage', 'pass', '--id', 'impeccable-typeset-pass'); t('with Gemini blocked and no fallback decision the runner is refused', x.status !== 0 && /no fallback decision/.test(out(x)), out(x));
    writeFileSync(join(pd, 'private/fallback.json'), JSON.stringify({ runner: 'claude' })); x = ri('--cmd', 'typeset', '--stage', 'pass'); t('a Claude fallback is handed back to the agent with exact steps (exit 3)', x.status === 3 && /--ran-by claude/.test(out(x)), out(x));
  }
}

// 23. clinic wording is not part of the general claim checks
{
  const tv = trade => { const td = join(dir, 'trade-' + trade); mkdirSync(td, { recursive: true }); writeFileSync(join(td, 'SCOPE.md'), `Trade: ${trade}\n`); const r0 = spawnSync('node', ['--input-type=module', '-e', `import { extract } from ${JSON.stringify('file:///' + join(S, 'brief-lib.mjs').replace(/\\/g, '/'))}; console.log(JSON.stringify(extract('We treat sciatica with dry needling. Board certified DC. Padel players welcome. Tower B, 4th street.').map(c => c.kind + ':' + c.key)));`], { cwd: td, encoding: 'utf8' }); try { return JSON.parse(r0.stdout.trim()); } catch { return [r0.stderr]; } };
  const roof = tv('roofing'), clinic = tv('chiropractic clinic');
  t('a roofing trade does not get clinic claim words (sciatica, dry needling, DC)', !roof.some(x => /^(condition|service):/.test(x)) && !roof.some(x => /^credential:dc$/.test(x)) && roof.includes('sport:padel'), JSON.stringify(roof));
  t('a chiropractic trade loads the health words', clinic.includes('condition:sciatica') && clinic.some(x => /^service:dry needling/.test(x)), JSON.stringify(clinic));
}

// 24. :pages after pages-open: gate 7 does not re-demand the nine pass receipts or their order, but requires decisions-check.json (ok:true)
{
  const pgd = join(dir, 'pagesproj'); mkdirSync(join(pgd, 'private/pass'), { recursive: true });
  writeFileSync(join(pgd, 'SCOPE.md'), 'Scope: full\n');
  writeFileSync(join(pgd, 'SITEMAP.json'), JSON.stringify({ pages: [{ slug: '/' }, { slug: '/services' }] }));
  writeFileSync(join(pgd, 'AGENTS.md'), 'Stack: astro-static\n');
  const gp = (...a) => spawnSync('node', [join(S, 'gate.mjs'), ...a], { cwd: pgd, encoding: 'utf8' });
  const sp = (...a) => spawnSync('node', [join(S, 'state.mjs'), ...a], { cwd: pgd, encoding: 'utf8' });
  // Without pages-open in phase-log, Scope: full STILL demands all 22 receipts on gate 7 (cannot bypass Home :pass by editing SCOPE.md)
  let x = gp('status'); t('Scope: full WITHOUT pages-open still demands all 22 receipts on gate 7 (including the 9 pass receipts)', /7\. Score and fix loop\s+receipts 0\/22/.test(out(x)), out(x));
  // Now log pages-open (Home done 0..9, then reopened 4,6,7,8,9 + pages-open event)
  const logLines = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(ph => JSON.stringify({ event: 'done', phase: ph, backfill: 'seed', predates: '0.6.0' }))
    .concat([4, 6, 7, 8, 9].map(ph => JSON.stringify({ event: 'reopen', phase: ph, note: 'pages-open' })))
    .concat([JSON.stringify({ event: 'pages-open', approvedQuote: 'Home approved', feedback: 'looks great' })]);
  writeFileSync(join(pgd, 'private/phase-log.jsonl'), logLines.join('\n') + '\n');
  x = gp('status'); t('after pages-open, gate 7 does not re-demand the nine pass receipts (0/9 instead of 0/22)', /7\. Score and fix loop\s+receipts 0\/9/.test(out(x)), out(x));
  x = gp('done', '7'); t('after pages-open, missing private/pass/decisions-check.json is STILL refused on gate 7', x.status === 1 && /decisions-check\.json/.test(out(x)), out(x));
  x = gp('done', '6'); t('after pages-open, missing private/pass/decisions-check.json is also refused on gate 6', x.status === 1 && /decisions-check\.json/.test(out(x)), out(x));
  writeFileSync(join(pgd, 'private/pass/decisions-check.json'), JSON.stringify({ ok: false }));
  x = gp('done', '7'); t('after pages-open, decisions-check.json with ok:false is refused', x.status === 1 && /decisions-check\.json/.test(out(x)), out(x));
  writeFileSync(join(pgd, 'private/pass/decisions-check.json'), JSON.stringify({ ok: true }));
  x = gp('done', '7'); t('after pages-open with decisions-check.json ok:true, gate 7 never asks for pass receipts or pass order', !/decisions-check\.json|impeccable-typeset-pass|pass-decisions|pass order/.test(out(x)), out(x));
  // state.mjs show should not tell the user to run :pass on phase 7 after pages-open
  writeFileSync(join(pgd, 'private/phase-log.jsonl'), logLines.concat([JSON.stringify({ event: 'done', phase: 4 }), JSON.stringify({ event: 'done', phase: 6 })]).join('\n') + '\n');
  mkdirSync(join(pgd, 'private/receipts'), { recursive: true });
  writeFileSync(join(pgd, 'private/receipts/001-smart-website-score.json'), JSON.stringify({ id: 'score-1', status: 'ok' }));
  x = sp('show'); t('state.mjs show does not prompt :pass on phase 7 after pages-open', /Next command: \/smart-website:score/.test(out(x)) && !/\/smart-website:pass/.test(out(x)), out(x));
}

// 25. probe-gemini.mjs runnerSpec: -y fallback, --yolo, missing auto flag, and path with spaces
{
  const rsd = join(dir, 'rs dir with spaces'); mkdirSync(rsd, { recursive: true });
  const ext = process.platform === 'win32' ? '.cmd' : '.sh';
  const mkFake = (name, helpLines) => {
    const p = join(rsd, name + ext);
    if (process.platform === 'win32') writeFileSync(p, `@echo off\r\nif "%~1"=="--help" (\r\n${helpLines.map(l => `  echo ${l}`).join('\r\n')}\r\n  exit /b 0\r\n)\r\n`);
    else { writeFileSync(p, `#!/bin/sh\nif [ "$1" = "--help" ]; then\n${helpLines.map(l => `  echo "${l}"`).join('\n')}\n  exit 0\nfi\n`); chmodSync(p, 0o755); }
    return p;
  };
  const binY = mkFake('gem-y', ['  -p  non-interactive prompt', '  -y  auto-approve']);
  const binYolo = mkFake('gem-yolo', ['  --prompt  non-interactive prompt', '  --yolo  auto-approve']);
  const binNoAuto = mkFake('gem-noauto', ['  -p  non-interactive prompt']);
  const evalRS = binPath => {
    const r0 = spawnSync('node', ['--input-type=module', '-e', `import { runnerSpec } from ${JSON.stringify('file:///' + join(S, 'probe-gemini.mjs').replace(/\\/g, '/'))}; console.log(JSON.stringify(runnerSpec('gemini', ${JSON.stringify(binPath)}, ${JSON.stringify(join(rsd, 'prompt file.md'))}, 'hi')));`], { cwd: dir, encoding: 'utf8' });
    try { return JSON.parse(r0.stdout.trim()); } catch { return { parseErr: out(r0) }; }
  };
  const sY = evalRS(binY); t('runnerSpec accepts -y fallback (including binary in a path with spaces)', !sY.error && Array.isArray(sY.args) && sY.args.includes('-y') && sY.args.includes('-p'), JSON.stringify(sY));
  const sYolo = evalRS(binYolo); t('runnerSpec accepts --yolo', !sYolo.error && Array.isArray(sYolo.args) && sYolo.args.includes('--yolo') && sYolo.args.includes('--prompt'), JSON.stringify(sYolo));
  const sNo = evalRS(binNoAuto); t('runnerSpec refuses a binary with no auto-approve flag', !!sNo.error && /auto-approve/.test(sNo.error), JSON.stringify(sNo));
}

// ================= 0.6.1 Look (archetypes, distance check, flexible surfaces, loud looks) =================
// 26. looks.json + cards.mjs look + phase 3 gate receipt count
{
  const looksFile = refFile('looks.json');
  const looks = JSON.parse(readFileSync(looksFile, 'utf8'));
  const requiredIds = ['clinical-calm', 'editorial-warm', 'industrial-bold', 'electric-loud', 'rustic-craft', 'modern-minimal', 'bright-playful', 'luxury-dark'];
  const BANNED = new Set(['inter', 'geist', 'poppins', 'space grotesk', 'plus jakarta sans', 'manrope', 'dm sans', 'outfit', 'sora', 'instrument serif']);
  const archIds = new Set((looks.archetypes || []).map(a => a.id));
  const hasAll8 = requiredIds.every(id => archIds.has(id)) && (looks.archetypes || []).length >= 8;
  const anyBanned = (looks.archetypes || []).some(a => (a.exampleFontPairs || []).some(p => BANNED.has((p.display || '').toLowerCase()) || BANNED.has((p.body || '').toLowerCase())));
  t('looks.json has at least 8 archetypes (all required ids) and zero banned fonts', hasAll8 && !anyBanned, `count=${(looks.archetypes || []).length}, anyBanned=${anyBanned}`);

  const ld = join(dir, 'lookproj'); mkdirSync(ld, { recursive: true });
  const runL = (script, ...a) => spawnSync('node', [join(S, script), ...a], { cwd: ld, encoding: 'utf8' });
  let x = runL('cards.mjs', 'look', '--archetype', 'electric-loud', '--card', 'look');
  t('cards.mjs look without an answered card is refused', x.status !== 0 && /no answered card/.test(out(x)), out(x));
  runL('cards.mjs', 'record', '--id', 'look', '--question', 'Which visual look fits this electrical trade best?', '--options', 'Electric Loud (Recommended) :: saturated purple+orange, Saira condensed caps, mascot | Industrial Bold :: dark steel, Barlow Condensed | Modern Minimal :: sharp white+ink, grotesque', '--answer', 'Electric Loud');
  x = runL('cards.mjs', 'look', '--archetype', 'made-up-look', '--card', 'look');
  t('cards.mjs look with an unknown archetype is refused', x.status !== 0 && /unknown archetype/.test(out(x)), out(x));
  x = runL('cards.mjs', 'look', '--archetype', 'electric-loud', '--card', 'look', '--accent-hue', '#14B8A6', '--radius', 'large', '--hero-shape', 'full-bleed-illustration');
  const lk = existsSync(join(ld, 'private/LOOK.json')) ? JSON.parse(readFileSync(join(ld, 'private/LOOK.json'), 'utf8')) : null;
  t('cards.mjs look records private/LOOK.json with id, tone, displayFontClass, accentHue, radius and heroShape', x.status === 0 && lk && lk.id === 'electric-loud' && lk.tone === 'loud' && lk.displayFontClass === 'condensed-caps' && lk.radius === 'large' && lk.heroShape === 'full-bleed-illustration' && lk.accentHue === 173, out(x) + JSON.stringify(lk));
  writeFileSync(join(ld, 'private/lane.txt'), 'scratch\n');
  x = runL('gate.mjs', 'status');
  t('phase 3 non-base lane now requires 5 receipts (including look-distinct)', /3\. Init, look, style sheet, DESIGN.md\s+receipts 0\/5/.test(out(x)), out(x));
}

// 27. check-distinct.mjs: clinical-calm first project PASS, roofing v1 FAIL, cheats FAIL, sameFamily card+quote PASS, electric-loud PASS
{
  const dd = join(dir, 'distproj'); mkdirSync(dd, { recursive: true });
  const runD = (script, ...a) => spawnSync('node', [join(S, script), ...a], { cwd: dd, encoding: 'utf8' });
  const wd2 = (f, t0) => { mkdirSync(dirname(join(dd, f)), { recursive: true }); writeFileSync(join(dd, f), t0); };
  const rambrijReal = 'C:/Hadi/Clients/Dr Ranen Rambrij/dr-ranen-rambrij/DESIGN.md';
  const rambrijCopy = existsSync(rambrijReal)
    ? readFileSync(rambrijReal, 'utf8')
    : '---\nname: Dr. Ranen Rambrij\ncolors:\n  page: "#EEF3F2"\n  paper: "#FFFFFF"\n  ink: "#0F2A30"\n  deep: "#0F3A41"\n  light-teal: "#7FD1C7"\n  tint: "#DCEDEA"\n  muted: "#4B6166"\n  book-now: "#C8432A"\ntypography:\n  display:\n    fontFamily: "Instrument Serif, Georgia, serif"\n  body:\n    fontFamily: "DM Sans, system-ui, sans-serif"\nrounded:\n  surface: "0"\n  control: "0"\nspacing:\n  container: "1240px"\n---\n# Design System: Dr. Ranen Rambrij\nFonts are a written client exception (Instrument Serif and DM Sans) in CONTEXT.md.\n## Components\nCards.\n';
  wd2('empty-reg.json', JSON.stringify({ version: 1, builds: [] }));
  wd2('DESIGN.md', rambrijCopy);
  runD('cards.mjs', 'record', '--id', 'look', '--question', 'Which visual look fits this clinic best?', '--options', 'Clinical Calm (Recommended) :: pale teal, serif, calm | Editorial Warm :: warm cream, serif | Modern Minimal :: crisp white, grotesque', '--answer', 'Clinical Calm');
  runD('cards.mjs', 'look', '--archetype', 'clinical-calm', '--card', 'look', '--accent-hue', '#C8432A', '--radius', '0', '--hero-shape', 'split', '--neutral-temp', 'cool');
  let x = runD('check-distinct.mjs', '--registry', 'empty-reg.json', '--project', 'dr-ranen-rambrij');
  t('clinical-calm seed look PASSES distance check as FIRST project with an empty registry copy', x.status === 0 && /look-distinct ok/.test(out(x)) && /Registry line for 0\.6\.2/.test(out(x)) && existsSync(join(dd, 'docs/previous-looks.json')), out(x));
  // Codex blocker: the shipped chiropractor must still PASS against the shipped registry (its own seed is its approved look), but not silently redesigned
  x = runD('check-distinct.mjs', '--no-append');
  t('shipped chiropractor (own seed in builds-registry.json) PASSES the default distance check', x.status === 0 && /shipped project/.test(out(x)), out(x));
  const lkSave = readFileSync(join(dd, 'private/LOOK.json'), 'utf8'); const lkDrift = JSON.parse(lkSave); lkDrift.heroShape = 'centered-type'; lkDrift.radius = 'large'; wd2('private/LOOK.json', JSON.stringify(lkDrift));
  x = runD('check-distinct.mjs', '--no-append');
  t('shipped chiropractor secretly redesigned (hero + radius changed) FAILS the drift check', x.status === 1 && /drifted|mismatch/.test(out(x)), out(x));
  wd2('private/LOOK.json', lkSave);
  x = runD('run-skill.mjs', 'smart-website', 'look-distinct', '--id', 'look-distinct', '--exec', 'node ' + JSON.stringify(join(S, 'check-distinct.mjs')) + ' --registry empty-reg.json', '--reads', 'DESIGN.md,private/LOOK.json', '--writes', 'docs/previous-looks.json');
  t('look-distinct receipt with a substitute --registry is refused', x.status !== 0 && /no arguments|tests only|must run/.test(out(x)), out(x));
  mkdirSync(join(dd, 'scripts'), { recursive: true }); copyFileSync(join(S, 'check-distinct.mjs'), join(dd, 'scripts/check-distinct.mjs'));
  x = runD('run-skill.mjs', 'smart-website', 'look-distinct', '--id', 'look-distinct', '--exec', 'node scripts/check-distinct.mjs', '--reads', 'DESIGN.md,private/LOOK.json', '--writes', 'docs/previous-looks.json');
  t('Codex blocker: look-distinct run through a copy of the checker in the project (not the installed one) never yields a receipt', x.status !== 0, out(x));
  { const lkS = readFileSync(join(dd, 'private/LOOK.json'), 'utf8'); const dsS = readFileSync(join(dd, 'DESIGN.md'), 'utf8');
    wd2('DESIGN.md', dsS.replace(/Instrument Serif/g, 'Bricolage Grotesque').replace(/#C8432A/gi, '#2255DD')); const lk2 = JSON.parse(lkS); lk2.displayFontClass = 'grotesque'; lk2.accentHue = 225; lk2.accentHex = '#2255DD'; wd2('private/LOOK.json', JSON.stringify(lk2));
    x = runD('check-distinct.mjs', '--no-append');
    t('Codex blocker: a new project that only borrows the shipped name is not grandfathered (needs the shipped fonts and accent)', !/shipped project/.test(out(x)), out(x));
    wd2('DESIGN.md', dsS); wd2('private/LOOK.json', lkS); }

  // Roofing v1 look: Fraunces + Source Sans 3, slate #192024 + terracotta #B54A28, radius 4px, split hero, editorial-warm
  const roofDesign = [
    '---',
    'name: Northside Roofing',
    'default-surface: paper',
    'tokens:',
    '  --s-slate: "#192024"',
    '  --s-slate-text: "#F7F8FA"',
    '  --s-slate-muted: "#9BA7B0"',
    '  --s-slate-border: "#2E383F"',
    '  --s-slate-accent: "#B54A28"',
    '  --s-paper: "#FAF8F5"',
    '  --s-paper-text: "#192024"',
    '  --s-paper-muted: "#5A656E"',
    '  --s-paper-border: "#DDD7CE"',
    '  --s-paper-accent: "#B54A28"',
    '  --s-sand: "#EFEAE2"',
    '  --s-sand-text: "#192024"',
    '  --s-sand-muted: "#5A656E"',
    '  --s-sand-border: "#D8D0C4"',
    '  --s-sand-accent: "#B54A28"',
    '  --font-display: "Fraunces, Georgia, serif"',
    '  --font-body: "Source Sans 3, system-ui, sans-serif"',
    '  --radius-surface: "4px"',
    '  --radius-control: "4px"',
    '  --container: "1240px"',
    '  --space-1: "8px"',
    '  --space-4: "96px"',
    '---',
    '# Design System: Northside Roofing',
    'One card component spec.',
  ].join('\n');
  wd2('DESIGN.md', roofDesign);
  runD('cards.mjs', 'record', '--id', 'look-roof', '--question', 'Which look?', '--options', 'Editorial Warm (Recommended) :: warm serif | Industrial Bold :: condensed dark', '--answer', 'Editorial Warm');
  runD('cards.mjs', 'look', '--archetype', 'editorial-warm', '--card', 'look-roof', '--accent-hue', '#B54A28', '--radius', '4px', '--hero-shape', 'split', '--neutral-temp', 'warm');
  x = runD('check-distinct.mjs', '--project', 'northside-roofing-fresh');
  t('roofing v1 look FAILS distance check against builds-registry.json', x.status === 1 && /LOOK-DISTINCT FAIL/.test(out(x)) && /too close/.test(out(x)), out(x));
  // Even against ONLY dr-ranen-rambrij in the registry (without northside-roofing-v1), roofing v1 still fails (only 2/5 axes differ)
  const fullReg = JSON.parse(readFileSync(refFile('builds-registry.json'), 'utf8'));
  wd2('only-rambrij.json', JSON.stringify({ version: 1, builds: fullReg.builds.filter(b => b.project === 'dr-ranen-rambrij') }));
  x = runD('check-distinct.mjs', '--registry', 'only-rambrij.json', '--project', 'northside-roofing-test');
  t('roofing v1 look ALSO FAILS against dr-ranen-rambrij alone (only 2/5 axes differ)', x.status === 1 && /only 2\/5 axes differ/.test(out(x)), out(x));

  // Cheat 1: hand-edit sameFamily: true into private/LOOK.json without a card + quote
  const badLk = JSON.parse(readFileSync(join(dd, 'private/LOOK.json'), 'utf8'));
  badLk.sameFamily = true; wd2('private/LOOK.json', JSON.stringify(badLk, null, 2));
  x = runD('check-distinct.mjs', '--project', 'northside-roofing-fresh');
  t('hand-edited sameFamily:true without Hadi card + quote is REFUSED', x.status === 1 && /sameFamily waiver.*invalid/.test(out(x)), out(x));

  // Cheat 2: lie in LOOK.json (claim condensed-caps + purple hue) while DESIGN.md still has Fraunces + terracotta
  wd2('private/LOOK.json', JSON.stringify({ id: 'electric-loud', tone: 'loud', displayFontClass: 'condensed-caps', accentHue: 270, neutralTemperature: 'saturated', radius: 'large', heroShape: 'full-bleed-illustration', card: 'look-roof' }));
  x = runD('check-distinct.mjs', '--project', 'northside-roofing-cheat');
  t('lying in LOOK.json against DESIGN.md tokens (font/hue/radius mismatch) is REFUSED', x.status === 1 && /display font mismatch/.test(out(x)) && /accent hue mismatch/.test(out(x)) && /radius mismatch/.test(out(x)), out(x));

  // Honest sameFamily waiver with card + quote -> PASSES
  runD('cards.mjs', 'look', '--archetype', 'editorial-warm', '--card', 'look-roof', '--accent-hue', '#B54A28', '--radius', '4px', '--hero-shape', 'split', '--neutral-temp', 'warm');
  runD('cards.mjs', 'record', '--id', 'sf-card', '--question', 'Keep sibling look for the second branch?', '--options', 'Keep as sibling site (Recommended) :: matches parent brand | Switch direction :: new palette', '--answer', 'Keep as sibling site', '--quote', 'Yes, client owns both branches and wants a sibling site');
  x = runD('cards.mjs', 'same-family', '--card', 'sf-card', '--reason', 'Client owns both branches and requested a sibling site');
  t('cards.mjs same-family records Hadi waiver on private/LOOK.json', x.status === 0, out(x));
  x = runD('check-distinct.mjs', '--project', 'northside-sibling');
  t('distance check PASSES with valid sameFamily card + quote', x.status === 0 && /sameFamily waiver accepted/.test(out(x)), out(x));

  // Electric-loud (voltvikings-style) passes cleanly against real builds-registry.json and leaves skill registry untouched
  const regBefore = readFileSync(refFile('builds-registry.json'), 'utf8');
  const voltDesign = [
    '---',
    'name: Spark & Hammer Electrical',
    'default-surface: paper',
    'tokens:',
    '  --s-purple: "#2B1454"',
    '  --s-purple-text: "#FFFFFF"',
    '  --s-purple-muted: "#D4C6F0"',
    '  --s-purple-border: "#4C2B87"',
    '  --s-purple-accent: "#F97316"',
    '  --s-orange: "#F97316"',
    '  --s-orange-text: "#1A102B"',
    '  --s-orange-muted: "#3B245E"',
    '  --s-orange-border: "#C2550A"',
    '  --s-orange-accent: "#2B1454"',
    '  --s-teal: "#14B8A6"',
    '  --s-teal-text: "#0B1D1B"',
    '  --s-teal-muted: "#1E4540"',
    '  --s-teal-border: "#0D8A7C"',
    '  --s-teal-accent: "#2B1454"',
    '  --s-paper: "#FAF8FF"',
    '  --s-paper-text: "#1A102B"',
    '  --s-paper-muted: "#56496E"',
    '  --s-paper-border: "#DDD4F0"',
    '  --s-paper-accent: "#14B8A6"',
    '  --font-display: "Saira, sans-serif"',
    '  --font-body: "Barlow, sans-serif"',
    '  --radius-surface: "16px"',
    '  --radius-control: "12px"',
    '  --container: "1240px"',
    '  --space-1: "8px"',
    '  --space-4: "96px"',
    '---',
    '# Design System: Spark & Hammer Electrical',
    'One card component with illustrated icon badge.',
  ].join('\n');
  wd2('DESIGN.md', voltDesign);
  runD('cards.mjs', 'record', '--id', 'look-volt', '--question', 'Which look fits this electrical brand best?', '--options', 'Electric Loud (Recommended) :: purple+orange+teal, Saira caps, mascot | Industrial Bold :: charcoal steel | Modern Minimal :: clean white', '--answer', 'Electric Loud');
  runD('cards.mjs', 'look', '--archetype', 'electric-loud', '--card', 'look-volt', '--accent-hue', '#14B8A6', '--radius', '16px', '--hero-shape', 'full-bleed-illustration', '--neutral-temp', 'saturated');
  x = runD('run-skill.mjs', 'smart-website', 'look-distinct', '--id', 'look-distinct', '--exec', 'echo ok', '--writes', 'docs/previous-looks.json');
  t('faking look-distinct receipt with echo is refused by registry', x.status !== 0, out(x));
  x = runD('run-skill.mjs', 'smart-website', 'look-distinct', '--id', 'look-distinct', '--exec', 'node ' + JSON.stringify(join(S, 'check-distinct.mjs')) + '', '--reads', 'DESIGN.md,private/LOOK.json', '--writes', 'docs/previous-looks.json');
  const regAfter = readFileSync(refFile('builds-registry.json'), 'utf8');
  t('electric-loud look PASSES via real look-distinct receipt, appends to docs/previous-looks.json, leaves skill registry untouched', x.status === 0 && regAfter === regBefore && /spark-hammer/.test(readFileSync(join(dd, 'docs/previous-looks.json'), 'utf8')), out(x));
  // A different project reusing that same electric-loud look fails against docs/previous-looks.json
  x = runD('check-distinct.mjs', '--project', 'copycat-electric');
  t('another project reusing the saved look in docs/previous-looks.json FAILS', x.status === 1 && /spark-hammer/.test(out(x)), out(x));
}

// 28. Flexible surfaces (--s-ink, --s-sun, --s-paper), 2-surface fail, undefined surface fail, legacy 5 & Dr Ranen Rambrij DESIGN.md pass
{
  const sd = join(dir, 'surfproj'); mkdirSync(join(sd, 'src/styles'), { recursive: true }); mkdirSync(join(sd, 'content'), { recursive: true });
  const runS = (script, ...a) => spawnSync('node', [join(S, script), ...a], { cwd: sd, encoding: 'utf8' });
  const ws = (f, t0) => { mkdirSync(dirname(join(sd, f)), { recursive: true }); writeFileSync(join(sd, f), t0); };
  ws('content/site.json', '{}');
  const threeSurfDesign = [
    '---',
    'name: Sun & Ink Trades',
    'default-surface: paper',
    'tokens:',
    '  --s-ink: "#14181F"',
    '  --s-ink-text: "#F7F8FA"',
    '  --s-ink-muted: "#A9B4C2"',
    '  --s-ink-border: "#2A3240"',
    '  --s-ink-accent: "#FFB703"',
    '  --s-sun: "#FFB703"',
    '  --s-sun-text: "#14181F"',
    '  --s-sun-muted: "#3D2F00"',
    '  --s-sun-border: "#D99B00"',
    '  --s-sun-accent: "#14181F"',
    '  --s-paper: "#FAF7F0"',
    '  --s-paper-text: "#14181F"',
    '  --s-paper-muted: "#545E6B"',
    '  --s-paper-border: "#E2DACB"',
    '  --s-paper-accent: "#14181F"',
    '  --font-display: "Saira, sans-serif"',
    '  --font-body: "Barlow, sans-serif"',
    '  --radius-surface: "8px"',
    '  --radius-control: "8px"',
    '  --container: "1240px"',
    '  --space-1: "8px"',
    '  --space-4: "96px"',
    '---',
    '# Design System',
    'One card component.',
  ].join('\n');
  const threeSurfCss = [
    ':root {',
    '  --s-ink: #14181f; --s-ink-text: #f7f8fa; --s-ink-muted: #a9b4c2; --s-ink-border: #2a3240; --s-ink-accent: #ffb703;',
    '  --s-sun: #ffb703; --s-sun-text: #14181f; --s-sun-muted: #3d2f00; --s-sun-border: #d99b00; --s-sun-accent: #14181f;',
    '  --s-paper: #faf7f0; --s-paper-text: #14181f; --s-paper-muted: #545e6b; --s-paper-border: #e2dacb; --s-paper-accent: #14181f;',
    '  --font-display: Saira, sans-serif; --font-body: Barlow, sans-serif;',
    '  --radius-surface: 8px; --radius-control: 8px; --container: 1240px; --space-1: 8px; --space-4: 96px;',
    '}',
    'body { background: var(--s-paper); color: var(--s-paper-text); font-family: var(--font-body); }',
  ].join('\n');
  ws('DESIGN.md', threeSurfDesign);
  ws('src/styles/tokens.css', threeSurfCss);
  ws('SECTION-MAP.json', JSON.stringify({ routes: { home: [{ section_id: 'hero', surface: 'ink', elements: ['h1', 'p', 'cta'] }, { section_id: 'services', surface: 'paper', elements: ['h2', 'cards'] }, { section_id: 'offer', surface: 'sun', elements: ['h2', 'cta'] }, { section_id: 'footer', surface: 'ink', elements: ['nav', 'cta'] }] } }));
  ws('RHYTHM.md', 'Rhythm edges: open ink, close ink\n| page | section_id | surface | note |\n| --- | --- | --- | --- |\n| home | hero | ink | dark opener |\n| home | services | paper | default |\n| home | offer | sun | highlight |\n| home | footer | ink | dark close |\n');
  let x = runS('check-cohesion.mjs', 'all');
  t('custom surfaces (--s-ink, --s-sun, --s-paper) PASS check-cohesion all', x.status === 0, out(x));
  x = runS('lint-tokens.mjs');
  t('custom surfaces + Saira/Barlow PASS lint-tokens (ignores default-surface metadata key)', x.status === 0, out(x));
  x = runS('state.mjs', 'show');
  t('state.mjs show reports the custom surfaces and default surface', /Surfaces: ink, sun, paper \(default: paper\)/.test(out(x)), out(x));

  // Real Chromium check-rhythm with custom surfaces --s-ink, --s-sun, --s-paper
  const pw3 = spawnSync('node', ['-e', "require('playwright')"], { cwd: sd, encoding: 'utf8' });
  if (pw3.status === 0) {
    ws('custom-rhythm.html', `<html><head><style>${threeSurfCss} section,footer{padding:40px}#hero,#footer{background:var(--s-ink);color:var(--s-ink-text)}#services{background:var(--s-paper);color:var(--s-paper-text)}#offer{background:var(--s-sun);color:var(--s-sun-text)}</style></head><body><main><section id=hero><h1>Hero</h1></section><section id=services><h2>Services</h2></section><section id=offer><h2>Offer</h2></section></main><footer id=footer><p>Footer</p></footer></body></html>`);
    x = runS('check-rhythm.mjs', '--url', 'file://' + join(sd, 'custom-rhythm.html'), '--page', 'home');
    t('check-rhythm.mjs PASSES rendered page with custom surfaces (--s-ink, --s-sun, --s-paper)', x.status === 0, out(x));
  }

  // Undefined surface in SECTION-MAP.json FAILS
  ws('SECTION-MAP.json', JSON.stringify({ routes: { home: [{ section_id: 'hero', surface: 'ocean', elements: ['h1'] }, { section_id: 'services', surface: 'paper', elements: ['h2'] }] } }));
  x = runS('check-cohesion.mjs', 'rhythm');
  t('undefined surface ("ocean") in SECTION-MAP.json FAILS check-cohesion rhythm', x.status === 1 && /ocean/.test(out(x)) && /not defined/.test(out(x)), out(x));

  // Two surfaces only FAILS
  ws('DESIGN.md', '---\ndefault-surface: paper\ntokens:\n  --s-ink: "#14181F"\n  --s-ink-text: "#FFFFFF"\n  --s-ink-muted: "#AAAAAA"\n  --s-ink-border: "#333333"\n  --s-ink-accent: "#FFB703"\n  --s-paper: "#FAF7F0"\n  --s-paper-text: "#14181F"\n  --s-paper-muted: "#555555"\n  --s-paper-border: "#DDDDDD"\n  --s-paper-accent: "#14181F"\n---\n');
  x = runS('check-cohesion.mjs', 'tokens');
  t('DESIGN.md with only TWO surfaces FAILS check-cohesion tokens', x.status === 1 && /at least 3/.test(out(x)), out(x));

  // 3 surfaces missing a sub-token (-muted) or missing default-surface FAILS
  ws('DESIGN.md', threeSurfDesign.replace('  --s-sun-muted: "#3D2F00"\n', '').replace('default-surface: paper\n', ''));
  x = runS('check-cohesion.mjs', 'tokens');
  t('DESIGN.md missing --s-sun-muted and default-surface FAILS', x.status === 1 && /--s-sun-muted/.test(out(x)) && /default-surface/.test(out(x)), out(x));

  // Legacy five surfaces still accepted
  ws('DESIGN.md', '---\ntokens:\n  --s-dark: "#0F3A41"\n  --s-light: "#EEF3F2"\n  --s-tint: "#DCEDEA"\n  --s-band: "#7FD1C7"\n  --s-image: "#0A2A30"\n---\n# Legacy Five\n');
  ws('SECTION-MAP.json', JSON.stringify({ routes: { home: [{ section_id: 'hero', elements: ['h1'] }, { section_id: 'services', elements: ['h2'] }, { section_id: 'band1', elements: ['p'] }, { section_id: 'footer', elements: ['p'] }] } }));
  ws('RHYTHM.md', '| page | section_id | surface | note |\n| --- | --- | --- | --- |\n| home | hero | dark | open |\n| home | services | light | body |\n| home | band1 | band | divider |\n| home | footer | dark | close |\n');
  x = runS('check-cohesion.mjs', 'all');
  t('legacy five surfaces (--s-dark/light/tint/band/image) still PASS check-cohesion all', x.status === 0, out(x));
  { const pd = join(dir, 'prose-surfaces'); mkdirSync(pd, { recursive: true }); writeFileSync(join(pd, 'DESIGN.md'), '---\nname: Prose\n---\nWe use --s-dark, --s-light, --s-tint, --s-band and --s-image somewhere in the text.\n');
    const r = spawnSync('node', ['--input-type=module', '-e', `import('file:///' + ${JSON.stringify(join(S, 'surface-lib.mjs').replace(/\\/g, '/'))}).then(m => { const r = m.parseDesignSurfaces('DESIGN.md'); console.log('MODE=' + r.mode); })`], { cwd: pd, encoding: 'utf8' });
    t('five legacy surface names only mentioned in prose are NOT accepted as defined surfaces', /MODE=none/.test(out(r)), out(r));
    writeFileSync(join(pd, 'DESIGN.md'), '---\nname: Prose2\n---\nPlanned: --s-dark: planned for later, --s-light: tbd, --s-tint: soon, --s-band: maybe, --s-image: no.\n');
    const r2 = spawnSync('node', ['--input-type=module', '-e', `import('file:///' + ${JSON.stringify(join(S, 'surface-lib.mjs').replace(/\\/g, '/'))}).then(m => { const r = m.parseDesignSurfaces('DESIGN.md'); console.log('MODE=' + r.mode); })`], { cwd: pd, encoding: 'utf8' });
    t('Codex blocker: "--s-dark: planned for later" style prose is NOT a legacy surface definition', /MODE=none/.test(out(r2)), out(r2));
    writeFileSync(join(pd, 'DESIGN.md'), '---\nname: Subs\ntokens:\n  --s-dark-text: "#fff"\n  --s-light-text: "#111"\n  --s-tint-text: "#111"\n  --s-band-text: "#111"\n  --s-image-text: "#fff"\n---\n');
    const r3 = spawnSync('node', ['--input-type=module', '-e', `import('file:///' + ${JSON.stringify(join(S, 'surface-lib.mjs').replace(/\\/g, '/'))}).then(m => { const r = m.parseDesignSurfaces('DESIGN.md'); console.log('MODE=' + r.mode + ' PROBLEMS=' + r.problems.length); })`], { cwd: pd, encoding: 'utf8' });
    t('Codex blocker: five legacy sub-tokens without base colours do not qualify as legacy-five', !/MODE=legacy-five/.test(out(r3)), out(r3)); }

  // Dr Ranen Rambrij's real DESIGN.md (read-only copy into temp folder, original never touched)
  const rambrijReal2 = 'C:/Hadi/Clients/Dr Ranen Rambrij/dr-ranen-rambrij/DESIGN.md';
  if (existsSync(rambrijReal2)) {
    ws('DESIGN.md', readFileSync(rambrijReal2, 'utf8'));
    ws('src/styles/tokens.css', ':root { --font-display: "Instrument Serif", Georgia, serif; --font-body: "DM Sans", system-ui, sans-serif; --page: #EEF3F2; }\nbody { font-family: var(--font-body); }\n');
    ws('SECTION-MAP.json', JSON.stringify({ routes: { home: [{ section_id: 'hero', surface: 'deep', elements: ['h1'] }, { section_id: 'services', surface: 'page', elements: ['h2'] }, { section_id: 'marquee', surface: 'light-teal', elements: ['p'] }, { section_id: 'footer', surface: 'footer', elements: ['p'] }] } }));
    ws('RHYTHM.md', '| page | section_id | surface | note |\n| --- | --- | --- | --- |\n| home | hero | deep | dark teal |\n| home | services | page | pale teal |\n| home | marquee | light-teal | band |\n| home | footer | footer | deep footer |\n');
    x = runS('check-cohesion.mjs', 'all');
    t('Dr Ranen Rambrij DESIGN.md (read-only copy) PASSES check-cohesion with its own token names', x.status === 0, out(x));
    x = runS('lint-tokens.mjs');
    t('Dr Ranen Rambrij DESIGN.md PASSES lint-tokens (legacy colors: schema + written Instrument Serif/DM Sans exception)', x.status === 0, out(x));
    x = runS('state.mjs', 'show');
    t('state.mjs agrees with lint-tokens on Dr Ranen Rambrij font exception', /Font exception:.*instrument serif/i.test(out(x)) && /dm sans/i.test(out(x)), out(x));
  }

  // 29. Banned font without exception fails lint-tokens
  ws('DESIGN.md', threeSurfDesign);
  ws('src/styles/tokens.css', threeSurfCss.replace('Saira, sans-serif', 'Inter, sans-serif'));
  x = runS('lint-tokens.mjs');
  t('banned font (Inter) without a written exception FAILS lint-tokens', x.status === 1 && /banned font "inter"/i.test(out(x)), out(x));
}

// ================= 0.6.1 Ten-gate walk fixes (Findings 1-10 + minor observations) =================
// 30. Finding 1 & 2: install-hooks.mjs and selftest.mjs run cleanly from .smart-website/
{
  const f1 = join(dir, 'f1-hooks'); mkdirSync(f1, { recursive: true });
  let x = spawnSync('node', [join(S, 'install-hooks.mjs')], { cwd: f1, encoding: 'utf8' });
  t('F1: initial install-hooks copies scripts and refs into .smart-website/', x.status === 0 && existsSync(join(f1, '.smart-website/install-hooks.mjs')) && existsSync(join(f1, '.smart-website/looks.json')) && existsSync(join(f1, '.smart-website/builds-registry.json')), out(x));
  const vBefore = readFileSync(join(f1, '.smart-website/VERSION.json'), 'utf8');
  writeFileSync(join(f1, 'package.json'), JSON.stringify({ name: 'f1', scripts: { build: 'echo ok' } }, null, 2));
  x = spawnSync('node', [join(f1, '.smart-website/install-hooks.mjs')], { cwd: f1, encoding: 'utf8' });
  const pk = JSON.parse(readFileSync(join(f1, 'package.json'), 'utf8'));
  t('F1: re-running node .smart-website/install-hooks.mjs succeeds without ERR_FS_CP_EINVAL and wires package.json', x.status === 0 && pk.scripts.prebuild === 'node .smart-website/gate.mjs guard build' && pk.scripts['gate:merge'] === 'node .smart-website/gate.mjs guard merge' && readFileSync(join(f1, '.smart-website/VERSION.json'), 'utf8') === vBefore, out(x));
  x = spawnSync('node', [join(f1, '.smart-website/gate.mjs'), 'guard', 'build'], { cwd: f1, encoding: 'utf8' });
  t('F1 cheat: wired prebuild guard still refuses build before gates 0-5 are done', x.status === 1 && /GUARD BUILD CLOSED/.test(out(x)), out(x));

  x = spawnSync('node', [join(f1, '.smart-website/selftest.mjs'), '--check-refs'], { cwd: f1, encoding: 'utf8' });
  t('F2: .smart-website/selftest.mjs resolves looks.json and builds-registry.json with no ../references/', x.status === 0 && /refs ok/.test(out(x)), out(x));
  const looksBak = readFileSync(join(f1, '.smart-website/looks.json'), 'utf8');
  rmSync(join(f1, '.smart-website/looks.json'));
  x = spawnSync('node', [join(f1, '.smart-website/selftest.mjs'), '--check-refs'], { cwd: f1, encoding: 'utf8' });
  t('F2 cheat: missing looks.json in .smart-website/ fails --check-refs', x.status === 1 && /looks\.json/.test(out(x)), out(x));
  writeFileSync(join(f1, '.smart-website/looks.json'), looksBak);
  const stSrc = readFileSync(join(S, 'selftest.mjs'), 'utf8').split('\n').filter(l => !/refFile|F2:/.test(l)).join('\n');
  t('F2: selftest.mjs has no bare join(S, "..", "references") calls left', !/join\(S,\s*['"]\.\.['"],\s*['"]references['"]/.test(stSrc));
}

// 31. Finding 3: flatJson keeps map_url, check-content matches maps.google.com, brief-lib strips URLs from address/phone extraction
{
  const f3 = join(dir, 'f3-maps'); mkdirSync(join(f3, 'content'), { recursive: true }); mkdirSync(join(f3, 'docs'), { recursive: true }); mkdirSync(join(f3, 'private'), { recursive: true });
  const run3 = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: f3, encoding: 'utf8' });
  writeFileSync(join(f3, 'SCOPE.md'), 'Trade: roofing\n');
  writeFileSync(join(f3, 'docs/CLIENT-BRIEF.md'), '### Q: Address?\nUnit 4, Meanwood Road, Leeds LS7 2JW.\nMap: https://maps.google.com/?q=Meanwood+Road+Leeds+LS7+2JW.\n');
  const allRowsExceptMap = ['who/name', 'who/credentials', 'who/years', 'who/story', 'who/photo', 'who/different', 'what/services', 'what/visit', 'what/for-whom', 'what/duration', 'what/cost', 'what/bring', 'proof/reviews', 'proof/rating', 'proof/associations', 'reach/cta', 'reach/phone', 'reach/whatsapp', 'reach/hours', 'reach/response-time', 'reach/parking-arrival', 'where/address', 'where/directions', 'where/landmarks', 'where/area-served', 'questions/faq', 'questions/payment', 'questions/insurance', 'questions/first-visit-steps', 'legal/privacy', 'legal/terms', 'legal/regulator'];
  writeFileSync(join(f3, 'private/content-na.json'), JSON.stringify(Object.fromEntries(allRowsExceptMap.map(k => [k, 'na']))));
  writeFileSync(join(f3, 'content/site.json'), JSON.stringify({ map_url: 'https://example.com/find-us' }));
  let x = run3('check-content.mjs', '--src', 'content');
  t('F3 cheat: non-map URL in map_url still FAILS where/map', x.status === 1 && /missing: where\/map/.test(out(x)), out(x));
  writeFileSync(join(f3, 'content/site.json'), JSON.stringify({ map_url: 'https://maps.google.com/?q=Meanwood+Road+Leeds+LS7+2JW', dir: { href: 'https://www.google.com/maps/search/?api=1&query=Meanwood+Road+Leeds+LS7+2JW', label: 'Get directions' }, coords: 'https://maps.google.com/@53.8123456,-1.5432109,17z' }));
  x = run3('check-content.mjs', '--src', 'content');
  t('F3: map_url with maps.google.com PASSES check-content where/map', x.status === 0, out(x));
  x = run3('check-brief.mjs', '--src', 'content', '--stage', 'mock');
  t('F3: map URLs containing Road and GPS coords do NOT trigger false address or phone claims in check-brief', x.status === 0, out(x));
  writeFileSync(join(f3, 'content/site.json'), JSON.stringify({ map_url: 'https://maps.google.com/?q=Meanwood+Road+Leeds+LS7+2JW', address: '99 Invented Road, Bradford BD1' }));
  x = run3('check-brief.mjs', '--src', 'content', '--stage', 'mock');
  t('F3 cheat: an actual invented street address still FAILS check-brief', x.status === 1 && /address/.test(out(x)), out(x));
}

// 32. Finding 4: guarantee(s) allowed on non-regulated trades when in CLIENT-BRIEF.md, still refused when unbriefed or on regulated trades
{
  const f4 = join(dir, 'f4-guarantee'); mkdirSync(join(f4, 'content'), { recursive: true }); mkdirSync(join(f4, 'docs'), { recursive: true });
  const run4 = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: f4, encoding: 'utf8' });
  writeFileSync(join(f4, 'SCOPE.md'), 'Trade: roofing\n');
  writeFileSync(join(f4, 'docs/CLIENT-BRIEF.md'), '### Q: Guarantee?\nAll re-roofs carry a written 10-year workmanship guarantee.\n');
  writeFileSync(join(f4, 'content/home.json'), JSON.stringify({ text: 'Backed by a written 10-year workmanship guarantee and clear guarantees on every job.' }));
  let x = run4('check-brief.mjs', '--src', 'content', '--stage', 'mock');
  t('F4: non-regulated trade with guarantee in CLIENT-BRIEF.md PASSES guarantee and plural guarantees', x.status === 0, out(x));
  writeFileSync(join(f4, 'content/home.json'), JSON.stringify({ text: '100% satisfaction on every roof.' }));
  x = run4('check-brief.mjs', '--src', 'content', '--stage', 'mock');
  t('F4 cheat: non-guarantee outcome promise (100% satisfaction) still FAILS on non-regulated trade', x.status === 1 && /outcome promise/.test(out(x)), out(x));
  writeFileSync(join(f4, 'docs/CLIENT-BRIEF.md'), '### Q: Services?\nRoof repairs and slate replacements across Leeds.\n');
  writeFileSync(join(f4, 'content/home.json'), JSON.stringify({ text: 'Every repair comes with a workmanship guarantee.' }));
  x = run4('check-brief.mjs', '--src', 'content', '--stage', 'mock');
  t('F4 cheat: guarantee NOT mentioned in CLIENT-BRIEF.md still FAILS on non-regulated trade', x.status === 1 && /outcome promise/.test(out(x)), out(x));
  writeFileSync(join(f4, 'SCOPE.md'), 'Trade: chiropractic clinic\n');
  writeFileSync(join(f4, 'docs/CLIENT-BRIEF.md'), '### Q: Promise?\nWe offer a satisfaction guarantee on every visit.\n');
  writeFileSync(join(f4, 'content/home.json'), JSON.stringify({ text: 'Satisfaction guarantee on every visit.' }));
  x = run4('check-brief.mjs', '--src', 'content', '--stage', 'mock');
  t('F4 cheat: regulated health trade STILL FAILS guarantee even when mentioned in CLIENT-BRIEF.md', x.status === 1 && /outcome promise/.test(out(x)), out(x));
}

// 33. Finding 5 & 6: Phase 5 scratch lane skips private/sbs (requires 1440+390 mocks); approval receipt requires handoff mode
{
  const f5 = join(dir, 'f5-mock'); mkdirSync(join(f5, 'private/mocks'), { recursive: true });
  const run5 = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: f5, encoding: 'utf8' });
  writeFileSync(join(f5, 'SECTION-MAP.json'), JSON.stringify({ routes: { home: [{ section_id: 'hero' }, { section_id: 'footer' }] } }));
  writeFileSync(join(f5, 'private/ASSET-MANIFEST.json'), JSON.stringify({ assets: [] }));
  writeFileSync(join(f5, 'private/CUT-LOG.md'), 'Cut 20 percent of planned elements: removed testimonials carousel and extra promo strip.');
  writeFileSync(join(f5, 'private/rhythm-strip.png'), 'png');
  writeFileSync(join(f5, 'private/mocks/home-v1-1440.png'), 'png');
  writeFileSync(join(f5, 'private/lane.txt'), 'reference\n');
  let x = run5('gate.mjs', 'done', '5', '--approved', 'v1', '--approved-quote', 'looks good');
  t('F5 cheat (reference lane): missing private/sbs/ still FAILS gate 5', x.status === 1 && /private\/sbs\//.test(out(x)), out(x));
  writeFileSync(join(f5, 'private/lane.txt'), 'scratch\n');
  x = run5('gate.mjs', 'done', '5', '--approved', 'v1', '--approved-quote', 'looks good');
  t('F5 cheat (scratch lane): missing 390 mock in private/mocks/ FAILS gate 5', x.status === 1 && /private\/mocks\/ needs Home mock images at 1440 and 390/.test(out(x)) && !/private\/sbs\//.test(out(x)), out(x));
  writeFileSync(join(f5, 'private/mocks/home-v1-390.png'), 'png');
  x = run5('gate.mjs', 'done', '5', '--approved', 'v1', '--approved-quote', 'looks good');
  t('F5 (scratch lane): 1440+390 mocks with no private/sbs/ clear mock/sbs checks', !/private\/sbs\/|private\/mocks\//.test(out(x)), out(x));

  // Finding 6: approval receipt must be handoff mode, required before done 5, and commands/mock.md matches
  t('F6 cheat: done 5 without approval receipt fails naming missing receipt "approval"', /missing receipt "approval"/.test(out(x)), out(x));
  writeFileSync(join(f5, 'private/CUT-LOG.md'), 'Cut 20 percent of planned elements: removed testimonials carousel and extra promo strip.'); // fresh mtime, so the freshness check cannot fire before the registry check
  x = run5('run-skill.mjs', 'smart-website', 'approval', '--id', 'approval', '--exec', 'echo ok', '--writes', 'private/CUT-LOG.md');
  t('F6 cheat: approval receipt in exec mode is refused by registry', x.status !== 0 && /handoff mode/.test(out(x)), out(x));
  run5('run-skill.mjs', '--begin', 'smart-website', 'approval', '--id', 'approval');
  run5('cards.mjs', 'record', '--id', 'mock-approval', '--question', 'Approve the Home mock and rhythm strip?', '--options', 'Approve these (Recommended) :: lock mocks | Change something :: revise', '--answer', 'Approve these');
  x = run5('run-skill.mjs', 'smart-website', 'approval', '--id', 'approval', '--writes', 'private/cards/mock-approval.json');
  t('F6: approval receipt made in handoff mode with mock-approval card is accepted', x.status === 0, out(x));
  x = run5('gate.mjs', 'done', '5', '--approved', 'v1', '--approved-quote', 'looks good');
  t('F6: gate 5 accepts the handoff approval receipt', !/missing receipt "approval"/.test(out(x)), out(x));
  const mockCmdFile = join(S, '..', '..', '..', 'commands', 'mock.md');
  if (existsSync(mockCmdFile)) {
    const mockMd = readFileSync(mockCmdFile, 'utf8');
    t('F6: commands/mock.md documents handoff approval receipt and brief-check-mock', /--begin smart-website approval --id approval/.test(mockMd) && /brief-check-mock/.test(mockMd));
  }
}

// 34. Finding 7, 8, 9: places vocab as kind:place, "Closed Sunday" word order, hyphenated "10-year" & "30-minute"
{
  const f7 = join(dir, 'f7-brief'); mkdirSync(join(f7, 'content'), { recursive: true }); mkdirSync(join(f7, 'docs'), { recursive: true });
  const run7 = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: f7, encoding: 'utf8' });
  writeFileSync(join(f7, 'SCOPE.md'), 'Trade: roofing\n');
  writeFileSync(join(f7, 'docs/claims-vocab.json'), JSON.stringify({ places: ['Leeds', 'Headingley', 'Chapel Allerton', 'Bradford'] }));
  writeFileSync(join(f7, 'docs/CLIENT-BRIEF.md'), '### Q: Details?\nFamily roofers in Leeds, Headingley and Chapel Allerton since 2008.\nMonday to Friday 7:30am to 6:00pm, Saturday 8:00am to 2:00pm. Closed Sunday.\nFull re-roofs carry a 10-year workmanship guarantee, repairs a 2-year leak-free guarantee, and a 30-minute roof check.\n');
  writeFileSync(join(f7, 'content/home.json'), JSON.stringify({
    hero: 'Trusted family roofers in Leeds since 2008.',
    review: 'Prompt fix on our terrace — Helen M., Headingley.',
    areas: 'Covering Chapel Allerton and Leeds.',
    hours: 'Monday to Friday 7:30am to 6:00pm. Saturday 8:00am to 2:00pm, closed Sunday. Sunday closed.',
    warranty: '10 years workmanship guarantee, 2 years on repairs, 30 minutes inspection.',
  }));
  let x = run7('check-brief.mjs', '--src', 'content', '--stage', 'mock');
  t('F7/F8/F9: places vocab, Closed Sunday/Sunday closed, and 10-year/2-year/30-minute PASS check-brief', x.status === 0, out(x));
  writeFileSync(join(f7, 'content/home.json'), JSON.stringify({ areas: 'Serving Bradford homeowners.' }));
  x = run7('check-brief.mjs', '--src', 'content', '--stage', 'mock');
  t('F7 cheat: unbriefed place ("Bradford") in claims-vocab.json FAILS as place claim', x.status === 1 && /place "Bradford"/.test(out(x)), out(x));
  writeFileSync(join(f7, 'content/home.json'), JSON.stringify({ hours: 'Closed Saturday.' }));
  x = run7('check-brief.mjs', '--src', 'content', '--stage', 'mock');
  t('F8 cheat: "Closed Saturday" FAILS when brief gives Saturday opening hours', x.status === 1 && /opening hours for sat/.test(out(x)), out(x));
  writeFileSync(join(f7, 'content/home.json'), JSON.stringify({ warranty: '15-year guarantee on every job.' }));
  x = run7('check-brief.mjs', '--src', 'content', '--stage', 'mock');
  t('F9 cheat: unbriefed hyphenated "15-year" FAILS check-brief', x.status === 1 && /years "15-year"/.test(out(x)), out(x));
  writeFileSync(join(f7, 'docs/CLIENT-BRIEF.md'), '### Q: Hours?\nMonday to Friday 7:30am to 6:00pm.\n');
  writeFileSync(join(f7, 'content/home.json'), JSON.stringify({ hours: 'Closed Sunday.' }));
  x = run7('check-brief.mjs', '--src', 'content', '--stage', 'mock');
  t('F8 cheat: "Closed Sunday" FAILS when brief never mentions Sunday is closed', x.status === 1 && /never says sun is closed/.test(out(x)), out(x));
}

// 35. Finding 10: Phase 6 allows laterWriterExists for impeccable-extract-home after impeccable-design-home, refuses hand-edit or unregistered receipt
{
  const f10 = join(dir, 'f10-p6'); mkdirSync(join(f10, 'src/pages'), { recursive: true }); mkdirSync(join(f10, 'dist'), { recursive: true }); mkdirSync(join(f10, 'private'), { recursive: true });
  const run10 = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: f10, encoding: 'utf8' });
  writeFileSync(join(f10, 'SCOPE.md'), 'Scope: home-first\n');
  writeFileSync(join(f10, 'AGENTS.md'), 'Stack: astro-static\n');
  writeFileSync(join(f10, 'private/tools.json'), JSON.stringify({ seats: { gemini: { ok: true, status: 'ok' } } }));
  writeFileSync(join(f10, 'dist/index.html'), '<html></html>');
  run10('run-skill.mjs', '--begin', 'impeccable', 'design', '--id', 'impeccable-design-home');
  writeFileSync(join(f10, 'src/pages/index.astro'), '<h1>v1</h1>\n');
  let x = run10('run-skill.mjs', 'impeccable', 'design', '--id', 'impeccable-design-home', '--writes', 'src/pages/index.astro', '--ran-by', 'gemini');
  t('F10 setup: impeccable-design-home receipt recorded', x.status === 0, out(x));
  // Cheat 1: edit src/pages/index.astro with a non-required free-form receipt -> must still fail impeccable-design-home
  run10('run-skill.mjs', '--begin', 'smart-website', 'sneaky', '--id', 'bypass-writer');
  writeFileSync(join(f10, 'src/pages/index.astro'), '<h1>v2-sneaky</h1>\n');
  run10('run-skill.mjs', 'smart-website', 'sneaky', '--id', 'bypass-writer', '--writes', 'src/pages/index.astro');
  x = run10('gate.mjs', 'done', '6');
  t('F10 cheat: non-required later receipt cannot bypass impeccable-design-home hash check', /impeccable-design-home.*edited after the receipt/.test(out(x)), out(x));
  // Honest: impeccable-extract-home edits src/pages/index.astro and records it in --writes
  run10('run-skill.mjs', '--begin', 'impeccable', 'extract', '--id', 'impeccable-extract-home');
  writeFileSync(join(f10, 'src/pages/index.astro'), '<h1>v3-extracted</h1>\n');
  x = run10('run-skill.mjs', 'impeccable', 'extract', '--id', 'impeccable-extract-home', '--writes', 'src/pages/index.astro', '--ran-by', 'gemini');
  t('F10 setup: impeccable-extract-home receipt recorded', x.status === 0, out(x));
  x = run10('gate.mjs', 'done', '6');
  t('F10: Phase 6 accepts src/pages/index.astro refactored by later impeccable-extract-home receipt', !/impeccable-design-home.*edited after|impeccable-extract-home.*edited after/.test(out(x)), out(x));
  // Cheat 2: hand-edit after impeccable-extract-home -> must fail
  writeFileSync(join(f10, 'src/pages/index.astro'), '<h1>v4-hand-edit</h1>\n');
  x = run10('gate.mjs', 'done', '6');
  t('F10 cheat: hand-edit after impeccable-extract-home still FAILS gate 6', /impeccable-extract-home.*edited after the receipt/.test(out(x)), out(x));
}

// 36. Minor observations: AGENTS.md bullet+bold Stack regex, decorative light-accent elements in lint-tokens
{
  const fm = join(dir, 'f-minor'); mkdirSync(join(fm, 'src/styles'), { recursive: true }); mkdirSync(join(fm, 'content'), { recursive: true });
  const runM = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: fm, encoding: 'utf8' });
  writeFileSync(join(fm, 'AGENTS.md'), '- **Stack:** `astro-static`\n- **Build output:** `dist`\n');
  let x = runM('state.mjs', 'show');
  t('Minor 1: state.mjs reads bullet+bold "- **Stack:** `astro-static`"', /Stack: astro-static/.test(out(x)), out(x));
  x = runM('gate.mjs', 'done', '0');
  t('Minor 1: gate 0 accepts bullet+bold Stack line in AGENTS.md', !/no "Stack:" line/.test(out(x)), out(x));
  writeFileSync(join(fm, 'AGENTS.md'), '# No stack here\n');
  x = runM('gate.mjs', 'done', '0');
  t('Minor 1 cheat: missing Stack line in AGENTS.md still FAILS gate 0', /no "Stack:" line/.test(out(x)), out(x));

  writeFileSync(join(fm, 'content/site.json'), '{}');
  writeFileSync(join(fm, 'DESIGN.md'), '---\ntokens:\n  accent: "#ffd000"\n  on-accent: "#111111"\n---\n');
  writeFileSync(join(fm, 'src/styles/d.css'), ':root { --accent: #ffd000; --on-accent: #111111; }\n.brand-accent-bar { width: 6px; height: 24px; background: var(--accent); }\n.rule::after { content: ""; background: var(--accent); }\n.prog-fill { height: 100%; width: 25%; background: var(--accent); font-size: 0; }\n');
  x = runM('lint-tokens.mjs');
  t('Minor 2: non-text decorative light-accent bars/pseudo-elements PASS lint-tokens', x.status === 0, out(x));
  writeFileSync(join(fm, 'src/styles/d.css'), ':root { --accent: #ffd000; --on-accent: #111111; }\n.badge { background: var(--accent); padding: var(--space-1); }\n');
  x = runM('lint-tokens.mjs');
  t('Minor 2 cheat: text container on light accent without dark ink token STILL FAILS lint-tokens', x.status === 1 && /without the dark ink token/.test(out(x)), out(x));
}

// ================= 0.6.1 Ten-gate walk fixes round 2 (Findings 11-23) =================
// 37. Finding 11: gate.mjs Phase 7 must not mutate sc with .pop() (no detect-0.json on round 1, checks detect-N on round N)
{
  const f11 = join(dir, 'f11-p7'); mkdirSync(join(f11, 'private/audit-1/states'), { recursive: true });
  const run11 = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: f11, encoding: 'utf8' });
  const scoreTxt = 'Cohesion colour rhythm | 9 | ok\nCohesion spacing | 9 | ok\nCohesion type | 9 | ok\nCohesion card consistency | 9 | ok\nCohesion state coverage | 9 | ok\n';
  writeFileSync(join(f11, 'private/audit-1/report.json'), JSON.stringify({ floor: { contrast: 'PASS' } }));
  writeFileSync(join(f11, 'private/audit-1/states/hover.png'), 'png');
  writeFileSync(join(f11, 'private/score-1.md'), scoreTxt);
  writeFileSync(join(f11, 'private/detect-1.json'), JSON.stringify({ findings: [{ id: 'd1', status: 'fixed', reason: '' }] }));
  let x = run11('gate.mjs', 'done', '7');
  t('F11: Round 1 checks private/detect-1.json (never asks for detect-0.json)', !/detect-0\.json|detect-1\.json/.test(out(x)), out(x));
  writeFileSync(join(f11, 'private/score-2.md'), scoreTxt);
  x = run11('gate.mjs', 'done', '7');
  t('F11 cheat: Round 2 without private/detect-2.json FAILS naming detect-2.json (does not validate stale detect-1.json)', /private\/detect-2\.json/.test(out(x)), out(x));
  writeFileSync(join(f11, 'private/detect-2.json'), JSON.stringify({ findings: [{ id: 'd2', status: 'open', reason: '' }] }));
  x = run11('gate.mjs', 'done', '7');
  t('F11 cheat: Round 2 unfixed finding in detect-2.json FAILS gate 7', /detect finding d2: not fixed/.test(out(x)), out(x));
  writeFileSync(join(f11, 'private/detect-2.json'), JSON.stringify({ findings: [{ id: 'd2', status: 'accepted', reason: 'intentional trade style' }] }));
  x = run11('gate.mjs', 'done', '7');
  t('F11: Round 2 with accepted finding+reason in detect-2.json clears detect check', !/detect-2\.json|detect finding d2/.test(out(x)), out(x));
}

// 38. Finding 12 & 14: run-impeccable accepts detect-N/critique-N (rejects mismatched cmd/stage) and strips .impeccable/ from :pass patches
{
  const f14 = join(dir, 'f14-ri'); mkdirSync(join(f14, 'private'), { recursive: true });
  writeFileSync(join(f14, 'private/tools.json'), JSON.stringify({ seats: { gemini: { ok: true, status: 'ok' } } }));
  writeFileSync(join(f14, 'fake-p7.mjs'), "import { writeFileSync, mkdirSync } from 'node:fs'; mkdirSync('private', { recursive: true }); writeFileSync('private/detect-2.json', JSON.stringify({ findings: [] })); writeFileSync('private/critique-2.md', '# Critique 2\\n');\n");
  const ri14 = (...a) => spawnSync('node', [join(S, 'run-impeccable.mjs'), ...a], { cwd: f14, encoding: 'utf8', env: { ...process.env, SW_SELFTEST: '1', SW_RUNNER_CMD: JSON.stringify(['node', join(f14, 'fake-p7.mjs')]) } });
  let x = ri14('--cmd', 'detect', '--stage', 'prepass', '--id', 'detect-2', '--writes', 'private/detect-2.json');
  t('F14: run-impeccable accepts Phase 7 round id detect-2 with --cmd detect --stage prepass', x.status === 0 && /receipt \d+: detect-2 ok/.test(out(x)), out(x));
  x = ri14('--cmd', 'critique', '--stage', 'score', '--id', 'critique-2', '--writes', 'private/critique-2.md');
  t('F14: run-impeccable accepts Phase 7 round id critique-2 with --cmd critique --stage score', x.status === 0 && /receipt \d+: critique-2 ok/.test(out(x)), out(x));
  x = ri14('--cmd', 'delight', '--stage', 'pass', '--id', 'detect-2', '--writes', 'private/detect-2.json');
  t('F14 cheat: mismatched --cmd delight with --id detect-2 is REFUSED', x.status !== 0 && /requires --cmd detect/.test(out(x)), out(x));
  x = ri14('--cmd', 'detect', '--stage', 'style', '--id', 'detect-2', '--writes', 'private/detect-2.json');
  t('F14 cheat: wrong stage "style" for --id detect-2 is REFUSED', x.status !== 0 && /stage "score" or "prepass"/.test(out(x)), out(x));

  const pw12 = spawnSync('node', ['-e', "require('playwright')"], { cwd: dir, encoding: 'utf8' });
  if (pw12.status !== 0) console.log('SKIP  F12 .impeccable pass leak check (playwright is not installed here)');
  else {
    const f12 = join(dir, 'f12-pass'); mkdirSync(join(f12, 'src'), { recursive: true }); mkdirSync(join(f12, 'private'), { recursive: true }); mkdirSync(join(f12, '.impeccable'), { recursive: true });
    writeFileSync(join(f12, 'AGENTS.md'), 'Stack: astro-static\n');
    writeFileSync(join(f12, 'package.json'), JSON.stringify({ name: 'f12', scripts: { build: 'node build.mjs' } }));
    writeFileSync(join(f12, 'build.mjs'), "import { cpSync, mkdirSync } from 'node:fs'; mkdirSync('dist', { recursive: true }); cpSync('src/index.html', 'dist/index.html');\n");
    writeFileSync(join(f12, 'src/index.html'), '<html><body><h1>Hello</h1></body></html>');
    writeFileSync(join(f12, '.impeccable/hook.cache.json'), JSON.stringify({ session: 'host' }));
    writeFileSync(join(f12, 'private/tools.json'), JSON.stringify({ seats: { gemini: { ok: true, status: 'ok' } } }));
    writeFileSync(join(f12, 'private/phase-log.jsonl'), JSON.stringify({ event: 'done', phase: 6 }) + '\n');
    writeFileSync(join(f12, 'fake-cache.mjs'), "import { mkdirSync, writeFileSync } from 'node:fs'; mkdirSync('.impeccable', { recursive: true }); writeFileSync('.impeccable/hook.cache.json', JSON.stringify({ session: process.cwd() }));\n");
    const ri12 = (...a) => spawnSync('node', [join(S, 'run-impeccable.mjs'), ...a], { cwd: f12, encoding: 'utf8', timeout: 240000, env: { ...process.env, SW_SELFTEST: '1', SW_RUNNER_CMD: JSON.stringify(['node', join(f12, 'fake-cache.mjs')]) } });
    x = ri12('--cmd', 'polish', '--stage', 'pass');
    const mp = existsSync(join(f12, 'private/pass/polish.json')) ? JSON.parse(readFileSync(join(f12, 'private/pass/polish.json'), 'utf8')) : null;
    const pp = existsSync(join(f12, 'private/pass/polish.patch')) ? readFileSync(join(f12, 'private/pass/polish.patch'), 'utf8') : 'missing';
    t('F12: .impeccable/hook.cache.json written during :pass is excluded from patch and keeps noChange:true', x.status === 0 && mp && mp.noChange === true && mp.visible === false && !pp.includes('.impeccable') && mp.files.length === 0, out(x) + JSON.stringify(mp));
    writeFileSync(join(f12, 'fake-cache.mjs'), "import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; mkdirSync('.impeccable', { recursive: true }); writeFileSync('.impeccable/hook.cache.json', JSON.stringify({ session: 'tmp-leak' })); writeFileSync('src/index.html', readFileSync('src/index.html', 'utf8').replace('Hello', 'Updated'));\n");
    x = ri12('--cmd', 'typeset', '--stage', 'pass');
    const pt = existsSync(join(f12, 'private/pass/typeset.patch')) ? readFileSync(join(f12, 'private/pass/typeset.patch'), 'utf8') : '';
    t('F12: real source edit lands in :pass patch without leaking .impeccable/', x.status === 0 && /src\/index\.html/.test(pt) && !pt.includes('.impeccable'), out(x));
  }
}

// 39. Finding 13: lint-tokens checks --button-height on button subjects only, not descendants like .btn-copy svg
{
  const f13 = join(dir, 'f13-btn'); mkdirSync(join(f13, 'src/styles'), { recursive: true }); mkdirSync(join(f13, 'content'), { recursive: true });
  const run13 = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: f13, encoding: 'utf8' });
  writeFileSync(join(f13, 'content/site.json'), '{}');
  writeFileSync(join(f13, 'DESIGN.md'), '---\ntokens:\n  button-height: "48px"\n  button-radius: "4px"\n  space-1: "8px"\n---\n');
  writeFileSync(join(f13, 'src/styles/btn.css'), ':root { --button-height: 48px; --button-radius: 4px; --space-1: 8px; }\n.btn-copy { height: var(--button-height); border-radius: var(--button-radius); }\n.btn-copy svg { height: 20px; width: 20px; }\n.btn-copy > span { padding: var(--space-1); }\n.btn-copy::after { content: ""; height: 2px; }\n');
  let x = run13('lint-tokens.mjs');
  t('F13: button descendant selectors (.btn-copy svg, .btn-copy > span, .btn-copy::after) PASS lint-tokens', x.status === 0, out(x));
  writeFileSync(join(f13, 'src/styles/btn.css'), ':root { --button-height: 48px; --button-radius: 4px; --space-1: 8px; }\na.btn-primary { height: 32px; }\n');
  x = run13('lint-tokens.mjs');
  t('F13 cheat: button subject selector (a.btn-primary) with wrong height STILL FAILS lint-tokens', x.status === 1 && /style sheet says 48px/.test(out(x)), out(x));
}

// 40. Finding 15 & 21: End-to-end regression walking Gates 4 -> 5 -> 8 with finish writes (polish on public/, clarify on content/) + anti-cheat checks
{
  const f15 = join(dir, 'f15-walk');
  mkdirSync(join(f15, 'content'), { recursive: true });
  mkdirSync(join(f15, 'public/assets'), { recursive: true });
  mkdirSync(join(f15, 'src/styles'), { recursive: true });
  mkdirSync(join(f15, 'src/pages'), { recursive: true });
  mkdirSync(join(f15, 'docs'), { recursive: true });
  mkdirSync(join(f15, 'private/mocks'), { recursive: true });
  mkdirSync(join(f15, 'private/export-shots'), { recursive: true });
  const run15 = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: f15, encoding: 'utf8' });
  const g15 = (...a) => spawnSync('git', a, { cwd: f15, encoding: 'utf8' });
  const sleep = ms => { const end = Date.now() + ms; while (Date.now() < end) {} };

  // Project setup + git repo (needed for export-site.mjs in Phase 8)
  writeFileSync(join(f15, '.gitignore'), 'dist\nprivate\n');
  writeFileSync(join(f15, 'AGENTS.md'), 'Stack: astro-static\nBuild output: dist\nBefore writing or changing any content, read docs/CLIENT-BRIEF.md. Never invent facts. Where sources disagree, the client\'s form wins.\n');
  writeFileSync(join(f15, 'CLAUDE.md'), '@AGENTS.md\nBrief: docs/CLIENT-BRIEF.md\n');
  writeFileSync(join(f15, 'WORKFLOW.md'), '# W\nLane: scratch\nCouncil seats: codex ok, gemini ok\nPreview project: north-roof.pages.dev\n## Go-live flip\nRemove noindex.\n## What we skipped and why\nNone.\n## Held\n## Change log\n');
  writeFileSync(join(f15, 'SCOPE.md'), '# Scope\nScope: home-first\nTrade: roofing\nCity: Leeds\nMain action: Get a free roof check\nGoals: fast static site, real reviews, clear guide prices.\n');
  writeFileSync(join(f15, 'DESIGN.md'), '---\ndefault-surface: paper\ntokens:\n  --s-ink: "#14181F"\n  --s-ink-text: "#FFFFFF"\n  --s-ink-muted: "#A0A8B0"\n  --s-ink-border: "#2A3038"\n  --s-ink-accent: "#F5C518"\n  --s-paper: "#FAF8F5"\n  --s-paper-text: "#14181F"\n  --s-paper-muted: "#555E68"\n  --s-paper-border: "#DDD7CE"\n  --s-paper-accent: "#14181F"\n  --s-band: "#ECE7DF"\n  --s-band-text: "#14181F"\n  --s-band-muted: "#555E68"\n  --s-band-border: "#D5CEC3"\n  --s-band-accent: "#14181F"\n  --font-display: "Saira, sans-serif"\n  --font-body: "Barlow, sans-serif"\n  --radius-surface: "4px"\n  --radius-control: "4px"\n  --container: "1240px"\n  --space-1: "8px"\n  --space-4: "96px"\n---\n# Design\nOne card component.\n');
  writeFileSync(join(f15, 'src/styles/tokens.css'), ':root{--s-ink:#14181f;--s-ink-text:#ffffff;--s-ink-muted:#a0a8b0;--s-ink-border:#2a3038;--s-ink-accent:#f5c518;--s-paper:#faf8f5;--s-paper-text:#14181f;--s-paper-muted:#555e68;--s-paper-border:#ddd7ce;--s-paper-accent:#14181f;--s-band:#ece7df;--s-band-text:#14181f;--s-band-muted:#555e68;--s-band-border:#d5cec3;--s-band-accent:#14181f;--font-display:Saira,sans-serif;--font-body:Barlow,sans-serif;--radius-surface:4px;--radius-control:4px;--container:1240px;--space-1:8px;--space-4:96px;}\nbody{background:var(--s-paper);color:var(--s-paper-text);font-family:var(--font-body);}\n');
  writeFileSync(join(f15, 'src/pages/index.astro'), '<html><body><h1>Northside Roofing</h1></body></html>');
  writeFileSync(join(f15, 'package.json'), JSON.stringify({ name: 'f15', scripts: { build: 'node build.mjs' } }));
  writeFileSync(join(f15, 'build.mjs'), "import { mkdirSync, readFileSync, writeFileSync, cpSync } from 'node:fs'; mkdirSync('dist/assets', { recursive: true }); const h = JSON.parse(readFileSync('content/home.json', 'utf8')); writeFileSync('dist/index.html', `<html><body><h1>${h.headline}</h1><p>${h.copy}</p></body></html>`); cpSync('public/assets/hero.svg', 'dist/assets/hero.svg');\n");
  writeFileSync(join(f15, 'docs/CLIENT-BRIEF.md'), '### Q: Business\nNorthside Roofing in Leeds since 2008. Phone 0113 496 0140. Mon-Fri 8am-5pm. Closed Sunday. Repairs from £140.\n### Q: Preparation\nPlease have clear driveway access ready before our visit.\n');
  writeFileSync(join(f15, 'private/tools.json'), JSON.stringify({ seats: { gemini: { ok: true, status: 'ok' }, codex: { ok: true, status: 'ok' } } }));
  run15('state.mjs', 'init');
  // Seed phases 0..3 as done (predates backfill) so we walk real gates 4 -> 5 -> 8 end-to-end
  writeFileSync(join(f15, 'private/phase-log.jsonl'), [0, 1, 2, 3].map(ph => JSON.stringify({ event: 'done', phase: ph, at: '2026-12-20T00:00:00.000Z', backfill: 'seed', predates: '0.6.0', ...(ph === 1 ? { lane: 'scratch' } : {}) })).join('\n') + '\n');

  // ---- Real Phase 4 ----
  const allNa15 = ['who/name', 'who/credentials', 'who/years', 'who/story', 'who/photo', 'who/different', 'what/services', 'what/visit', 'what/for-whom', 'what/duration', 'what/cost', 'what/bring', 'proof/reviews', 'proof/rating', 'proof/associations', 'reach/cta', 'reach/phone', 'reach/whatsapp', 'reach/hours', 'reach/response-time', 'reach/parking-arrival', 'where/address', 'where/map', 'where/directions', 'where/landmarks', 'where/area-served', 'questions/faq', 'questions/payment', 'questions/insurance', 'questions/first-visit-steps', 'legal/privacy', 'legal/terms', 'legal/regulator'];
  writeFileSync(join(f15, 'private/content-na.json'), JSON.stringify(Object.fromEntries(allNa15.map(k => [k, 'na']))));
  run15('run-skill.mjs', '--begin', 'smart-website', 'sitemap-builder', '--id', 'sitemap-builder');
  writeFileSync(join(f15, 'SITEMAP.json'), JSON.stringify({ pages: [{ slug: '/', layout: 'home', sections: [{ id: 'hero' }, { id: 'footer' }] }] }));
  run15('run-skill.mjs', 'smart-website', 'sitemap-builder', '--id', 'sitemap-builder', '--writes', 'SITEMAP.json');
  run15('run-skill.mjs', '--begin', 'smart-website', 'website-pass', '--id', 'website-pass');
  writeFileSync(join(f15, 'content/site.json'), JSON.stringify({ phone: '0113 496 0140', hours: 'Mon-Fri 8am-5pm. Closed Sunday.' }));
  writeFileSync(join(f15, 'content/home.json'), JSON.stringify({ headline: 'Northside Roofing in Leeds', copy: 'Repairs from £140 since 2008.' }));
  writeFileSync(join(f15, 'SECTION-MAP.json'), JSON.stringify({ routes: { home: [{ section_id: 'hero', component: 'Hero', variant: 'a', source: 'new', mobile: 'stack', surface: 'ink', word_budget: 40, elements: ['h1', 'p', 'cta'], visitor_question: 'what' }, { section_id: 'footer', component: 'Footer', variant: 'a', source: 'new', mobile: 'stack', surface: 'paper', word_budget: 30, elements: ['nav'], visitor_question: 'book' }] } }));
  writeFileSync(join(f15, 'RHYTHM.md'), 'Rhythm edges: open ink, close paper\n| page | section_id | surface | note |\n| --- | --- | --- | --- |\n| home | hero | ink | open |\n| home | footer | paper | close |\n');
  writeFileSync(join(f15, 'private/REQUIRED-SECTIONS.md'), 'Sticky CTA: Get a free roof check\nDirections: n/a - no walk-in yard\nSigned off: yes\n');
  run15('run-skill.mjs', 'smart-website', 'website-pass', '--id', 'website-pass', '--writes', 'content/site.json,content/home.json,SECTION-MAP.json,RHYTHM.md,private/REQUIRED-SECTIONS.md');
  run15('run-skill.mjs', 'smart-website', 'rhythm', '--id', 'rhythm', '--exec', 'node ' + JSON.stringify(join(S, 'check-cohesion.mjs')) + ' rhythm', '--reads', 'RHYTHM.md');
  run15('run-skill.mjs', 'smart-website', 'content-check', '--id', 'content-check', '--exec', 'node ' + JSON.stringify(join(S, 'check-content.mjs')) + ' --src content', '--reads', 'content/site.json,content/home.json', '--writes', 'private/content-check.json');
  let x = run15('gate.mjs', 'done', '4');
  t('F15 walk: real gate 4 closes cleanly', x.status === 0, out(x));
  const cc4Before = readFileSync(join(f15, 'private/content-check.json'), 'utf8');

  // ---- Real Phase 5 ----
  run15('run-skill.mjs', 'smart-website', 'brief-check-mock', '--id', 'brief-check-mock', '--exec', 'node ' + JSON.stringify(join(S, 'check-brief.mjs')) + ' --src content --stage mock', '--reads', 'docs/CLIENT-BRIEF.md,content/site.json,content/home.json', '--writes', 'private/brief-check-mock.json');
  run15('run-skill.mjs', '--begin', 'smart-website', 'assets', '--id', 'assets');
  writeFileSync(join(f15, 'public/assets/hero.svg'), '<svg viewBox="0 0 100 100"><rect width="100" height="100"/></svg>');
  writeFileSync(join(f15, 'private/ASSET-MANIFEST.json'), JSON.stringify({ assets: [] }));
  run15('run-skill.mjs', 'smart-website', 'assets', '--id', 'assets', '--writes', 'private/ASSET-MANIFEST.json,public/assets/hero.svg');
  run15('run-skill.mjs', '--begin', 'smart-website', 'mock-images', '--id', 'mock-images');
  writeFileSync(join(f15, 'private/CUT-LOG.md'), 'Cut 20 percent of planned clutter from the Home layout.');
  writeFileSync(join(f15, 'private/rhythm-strip.png'), 'png');
  writeFileSync(join(f15, 'private/mocks/home-v1-1440.png'), 'png1440');
  writeFileSync(join(f15, 'private/mocks/home-v1-390.png'), 'png390');
  run15('run-skill.mjs', 'smart-website', 'mock-images', '--id', 'mock-images', '--reads', 'content/home.json,SECTION-MAP.json,RHYTHM.md', '--writes', 'private/CUT-LOG.md,private/rhythm-strip.png,private/mocks/home-v1-1440.png,private/mocks/home-v1-390.png');
  run15('run-skill.mjs', '--begin', 'smart-website', 'approval', '--id', 'approval');
  run15('cards.mjs', 'record', '--id', 'mock-approval', '--question', 'Approve the Home mocks?', '--options', 'Approve (Recommended) :: lock mocks | Revise :: redo', '--answer', 'Approve');
  run15('run-skill.mjs', 'smart-website', 'approval', '--id', 'approval', '--writes', 'private/cards/mock-approval.json');
  x = run15('gate.mjs', 'done', '5', '--approved', 'mock-v1', '--approved-quote', 'looks great');
  t('F15 walk: real gate 5 closes cleanly', x.status === 0, out(x));

  // Seed phases 6 and 7 as done (predates backfill) so we can enter Phase 8
  const pl15 = readFileSync(join(f15, 'private/phase-log.jsonl'), 'utf8');
  writeFileSync(join(f15, 'private/phase-log.jsonl'), pl15 + [6, 7].map(ph => JSON.stringify({ event: 'done', phase: ph, at: new Date().toISOString(), backfill: 'seed', predates: '0.6.0' })).join('\n') + '\n');
  x = run15('gate.mjs', 'check', '8');
  t('F15 walk: gate 8 opens cleanly before any edits', x.status === 0, out(x));

  // CHEAT A: hand-edit content/home.json with NO receipt -> must FAIL check 8 and guard build
  const origHome15 = readFileSync(join(f15, 'content/home.json'), 'utf8');
  writeFileSync(join(f15, 'content/home.json'), JSON.stringify({ headline: 'Hand-edited cheat', copy: 'Repairs from £140 since 2008.' }));
  x = run15('gate.mjs', 'check', '8');
  t('F15 cheat: hand-editing content/home.json after gates 4-5 FAILS gate 8', x.status === 1 && /phase 4|phase 5/.test(out(x)), out(x));
  x = run15('gate.mjs', 'guard', 'build');
  t('F15 cheat: hand-editing content/home.json after gates 4-5 FAILS guard build', x.status === 1 && /phase 4|phase 5/.test(out(x)), out(x));

  // CHEAT B: unregistered free-form receipt cannot waive Phase 4/5 hash check
  run15('run-skill.mjs', '--begin', 'smart-website', 'sneaky', '--id', 'sneaky-writer');
  writeFileSync(join(f15, 'content/home.json'), JSON.stringify({ headline: 'Sneaky receipt edit', copy: 'Repairs from £140 since 2008.' }));
  run15('run-skill.mjs', 'smart-website', 'sneaky', '--id', 'sneaky-writer', '--writes', 'content/home.json');
  x = run15('gate.mjs', 'check', '8');
  t('F15 cheat: unregistered free-form receipt writing content/home.json STILL FAILS gate 8', x.status === 1 && /phase 4|phase 5/.test(out(x)), out(x));
  writeFileSync(join(f15, 'content/home.json'), origHome15);

  // HONEST PHASE 8: polish writes public/assets/hero.svg, harden writes src/pages/index.astro, clarify writes content/home.json
  run15('run-skill.mjs', '--begin', 'impeccable', 'polish', '--id', 'impeccable-polish-finish');
  writeFileSync(join(f15, 'public/assets/hero.svg'), '<svg width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100"/></svg>');
  x = run15('run-skill.mjs', 'impeccable', 'polish', '--id', 'impeccable-polish-finish', '--writes', 'public/assets/hero.svg', '--ran-by', 'gemini');
  t('F15 walk: impeccable-polish-finish edits public/assets/hero.svg', x.status === 0, out(x));

  run15('run-skill.mjs', '--begin', 'impeccable', 'harden', '--id', 'impeccable-harden-finish');
  writeFileSync(join(f15, 'src/pages/index.astro'), '<html><body><h1>Northside Roofing</h1><p>Hardened</p></body></html>');
  x = run15('run-skill.mjs', 'impeccable', 'harden', '--id', 'impeccable-harden-finish', '--writes', 'src/pages/index.astro', '--ran-by', 'gemini');
  t('F15 walk: impeccable-harden-finish writes src/pages/index.astro', x.status === 0, out(x));

  run15('run-skill.mjs', '--begin', 'impeccable', 'clarify', '--id', 'impeccable-clarify-finish');
  writeFileSync(join(f15, 'content/home.json'), JSON.stringify({ headline: 'Northside Roofing in Leeds', copy: 'Clear guide prices from £140 since 2008.' }));
  x = run15('run-skill.mjs', 'impeccable', 'clarify', '--id', 'impeccable-clarify-finish', '--writes', 'content/home.json', '--ran-by', 'gemini');
  t('F15 walk: impeccable-clarify-finish edits content/home.json', x.status === 0, out(x));

  // Local build + guard build + ad-hoc check-content.mjs without --out (Finding 21)
  x = run15('gate.mjs', 'guard', 'build');
  t('F15 walk: guard build stays OPEN after honest polish/clarify writes', x.status === 0, out(x));
  spawnSync('node', ['build.mjs'], { cwd: f15, encoding: 'utf8' });
  x = run15('check-content.mjs');
  t('F21: running check-content.mjs with dist/ present and no --out writes private/content-check-dist.json and does NOT clobber Phase 4 private/content-check.json', x.status === 0 && existsSync(join(f15, 'private/content-check-dist.json')) && readFileSync(join(f15, 'private/content-check.json'), 'utf8') === cc4Before, out(x));

  // Finish remaining Phase 8 receipts and close gate 8!
  run15('run-skill.mjs', 'smart-website', 'brief-check-clarify', '--id', 'brief-check-clarify', '--exec', 'node ' + JSON.stringify(join(S, 'check-brief.mjs')) + ' --src dist --stage clarify', '--writes', 'private/brief-check-clarify.json');
  run15('run-skill.mjs', 'smart-website', 'lint-tokens-final', '--id', 'lint-tokens-final', '--exec', 'node ' + JSON.stringify(join(S, 'lint-tokens.mjs')));
  run15('run-skill.mjs', 'smart-website', 'check-links-final', '--id', 'check-links-final', '--exec', 'node ' + JSON.stringify(join(S, 'check-links.mjs')), '--writes', 'private/check-links.json');
  run15('run-skill.mjs', '--begin', 'smart-website', 'checker', '--id', 'checker');
  writeFileSync(join(f15, 'private/checker.md'), 'pass\n');
  run15('run-skill.mjs', 'smart-website', 'checker', '--id', 'checker', '--writes', 'private/checker.md');
  run15('run-skill.mjs', '--begin', 'smart-website', 'contact-test', '--id', 'contact-test');
  writeFileSync(join(f15, 'private/contact-test.json'), '{"ok":true}\n');
  run15('run-skill.mjs', 'smart-website', 'contact-test', '--id', 'contact-test', '--writes', 'private/contact-test.json');
  // Seed valid lighthouse receipt (fake CLI not required to verify gate 4/5/8 hash logic)
  writeFileSync(join(f15, 'private/lh.json'), '{"perf":99}\n');
  const seqLh = String(readdirSync(join(f15, 'private/receipts')).filter(f => /^\d+-/.test(f)).length + 1).padStart(3, '0');
  writeFileSync(join(f15, `private/receipts/${seqLh}-smart-website-lighthouse.json`), JSON.stringify({ id: 'lighthouse', seq: Number(seqLh), skill: 'smart-website', command: 'lighthouse', mode: 'exec', started: new Date().toISOString(), ended: new Date().toISOString(), reads: [], writes: [], status: 'ok', execCommand: 'npx lighthouse http://127.0.0.1:4000' }));

  if (g15('init', '-q').status === 0) {
    g15('config', 'user.email', 'a@b.c'); g15('config', 'user.name', 'a'); g15('add', '-A'); g15('commit', '-q', '-m', 'finish');
    x = run15('export-site.mjs');
    t('F15 walk: clean-checkout export succeeds', x.status === 0, out(x));
    writeFileSync(join(f15, 'private/export-shots/home-1440.png'), 'png');
    run15('run-skill.mjs', 'smart-website', 'export', '--id', 'export', '--exec', 'node ' + JSON.stringify(join(S, 'export-site.mjs')) + ' --record-checks --check checker=pass --check leftoverSweep=pass --check localSearch=pass --check lighthouse=pass --check contactRoute=pass', '--writes', 'private/EXPORT.json');
    x = run15('gate.mjs', 'done', '8');
    t('F15 walk: gate 8 CLOSES cleanly after honest polish (public/) and clarify (content/) edits', x.status === 0 && /logged: phase 8/.test(out(x)), out(x));

    // CHEAT C: hand-edit content/home.json AFTER clarify -> check 9 MUST FAIL
    const clarifiedHome = readFileSync(join(f15, 'content/home.json'), 'utf8');
    writeFileSync(join(f15, 'content/home.json'), JSON.stringify({ headline: 'Post-clarify tamper', copy: 'Repairs from £140 since 2008.' }));
    x = run15('gate.mjs', 'check', '9');
    t('F15 cheat: hand-editing content/home.json AFTER clarify FAILS gate 9 check', x.status === 1 && /phase 4|phase 5/.test(out(x)), out(x));
    writeFileSync(join(f15, 'content/home.json'), clarifiedHome);

    // CHEAT D: tampering with Phase 4 private/content-check.json STILL FAILS gate 9 check
    writeFileSync(join(f15, 'private/content-check.json'), '{"tampered":true}\n');
    x = run15('gate.mjs', 'check', '9');
    t('F15/F21 cheat: tampering with non-mutable private/content-check.json STILL FAILS gate 9 check', x.status === 1 && /private\/content-check\.json/.test(out(x)), out(x));
    writeFileSync(join(f15, 'private/content-check.json'), cc4Before);
    x = run15('gate.mjs', 'check', '9');
    t('F15 walk: gate 9 OPENS cleanly when all hashes are honest', x.status === 0 && /GATE OPEN/.test(out(x)), out(x));
  }
}

// 41. Finding 16: export-lib ignores .impeccable/ runtime cache in dirtySource and SKIP_TOP
{
  const f16 = join(dir, 'f16-exp'); mkdirSync(join(f16, 'src'), { recursive: true });
  writeFileSync(join(f16, 'AGENTS.md'), 'Stack: astro-static\n');
  writeFileSync(join(f16, 'package.json'), JSON.stringify({ name: 'f16', scripts: { build: 'node build.mjs' } }));
  writeFileSync(join(f16, 'build.mjs'), "import { cpSync, mkdirSync } from 'node:fs'; mkdirSync('dist', { recursive: true }); cpSync('src/index.html', 'dist/index.html');\n");
  writeFileSync(join(f16, 'src/index.html'), '<html>ok</html>');
  writeFileSync(join(f16, '.gitignore'), 'dist\nprivate\n');
  const g16 = (...a) => spawnSync('git', a, { cwd: f16, encoding: 'utf8' });
  const ex16 = (...a) => spawnSync('node', [join(S, 'export-site.mjs'), ...a], { cwd: f16, encoding: 'utf8' });
  if (g16('init', '-q').status === 0) {
    g16('config', 'user.email', 'a@b.c'); g16('config', 'user.name', 'a'); g16('add', '-A'); g16('commit', '-q', '-m', 'init');
    mkdirSync(join(f16, '.impeccable'), { recursive: true });
    writeFileSync(join(f16, '.impeccable/design.json'), '{"runtime":true}');
    let x = ex16();
    t('F16: untracked .impeccable/design.json does not block export-site.mjs', x.status === 0, out(x));
    writeFileSync(join(f16, 'src/dirty.txt'), 'uncommitted');
    x = ex16();
    t('F16 cheat: untracked src/dirty.txt STILL blocks export-site.mjs', x.status === 1 && /source is not committed/.test(out(x)), out(x));
  }
}

// 42. Finding 17: ### Q: question headings stripped, insurance payment restricted to health trades, docs/left-out.json in PAPER
{
  const f17 = join(dir, 'f17-cov'); mkdirSync(join(f17, 'content'), { recursive: true }); mkdirSync(join(f17, 'docs'), { recursive: true });
  const run17 = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: f17, encoding: 'utf8' });
  writeFileSync(join(f17, 'SCOPE.md'), 'Trade: roofing\n');
  writeFileSync(join(f17, 'docs/CLIENT-BRIEF.md'), '### Q: Credentials, accreditations and insurance\nFull public liability insurance. We accept Visa.\n### Q1: Do you take Amex?\nNot answered.\n### Quality\nWritten 10-year guarantee.\n');
  writeFileSync(join(f17, 'content/home.json'), JSON.stringify({ copy: 'We accept Visa. Written 10-year guarantee.' }));
  let x = run17('check-brief.mjs', '--coverage', '--src', 'content', '--stage', 'coverage');
  t('F17: non-health trade coverage ignores ### Q: headings (Amex) and non-health "insurance" while preserving ### Quality', x.status === 0, out(x));
  writeFileSync(join(f17, 'content/home.json'), JSON.stringify({ copy: 'Written 10-year guarantee.' }));
  x = run17('check-brief.mjs', '--coverage', '--src', 'content', '--stage', 'coverage');
  t('F17 cheat: real payment method ("visa") missing from page STILL FAILS coverage', x.status === 1 && /payment "visa"/.test(out(x)), out(x));
  writeFileSync(join(f17, 'SCOPE.md'), 'Trade: chiropractic clinic\n');
  writeFileSync(join(f17, 'docs/CLIENT-BRIEF.md'), '### Q: Payment?\nWe accept insurance.\n');
  writeFileSync(join(f17, 'content/home.json'), JSON.stringify({ copy: 'Book your appointment today.' }));
  x = run17('check-brief.mjs', '--coverage', '--src', 'content', '--stage', 'coverage');
  t('F17 cheat: health trade STILL requires "insurance" in coverage check', x.status === 1 && /payment "insurance"/.test(out(x)), out(x));

  // docs/left-out.json allowed in PAPER (sameShip)
  const f17g = join(dir, 'f17-paper'); mkdirSync(join(f17g, 'src'), { recursive: true }); mkdirSync(join(f17g, 'docs'), { recursive: true });
  writeFileSync(join(f17g, 'AGENTS.md'), 'Stack: astro-static\n');
  writeFileSync(join(f17g, 'package.json'), JSON.stringify({ name: 'f17p', scripts: { build: 'node build.mjs' } }));
  writeFileSync(join(f17g, 'build.mjs'), "import { cpSync, mkdirSync } from 'node:fs'; mkdirSync('dist', { recursive: true }); cpSync('src/index.html', 'dist/index.html');\n");
  writeFileSync(join(f17g, 'src/index.html'), '<html>ok</html>');
  writeFileSync(join(f17g, '.gitignore'), 'dist\nprivate\n');
  const g17 = (...a) => spawnSync('git', a, { cwd: f17g, encoding: 'utf8' });
  const ex17 = (...a) => spawnSync('node', [join(S, 'export-site.mjs'), ...a], { cwd: f17g, encoding: 'utf8' });
  if (g17('init', '-q').status === 0) {
    g17('config', 'user.email', 'a@b.c'); g17('config', 'user.name', 'a'); g17('add', '-A'); g17('commit', '-q', '-m', 'v1');
    ex17();
    writeFileSync(join(f17g, 'docs/left-out.json'), JSON.stringify([{ text: 'cheque', reason: 'client no longer takes cheques' }]));
    g17('add', 'docs/left-out.json'); g17('commit', '-q', '-m', 'left-out');
    x = ex17('--verify');
    t('F17: committing docs/left-out.json after export still PASSES export-site --verify (sameShip)', x.status === 0, out(x));
  }
}

// 43. Finding 18: check-content.mjs what/bring recognizes home-visit preparation wording
{
  const f18 = join(dir, 'f18-bring'); mkdirSync(join(f18, 'content'), { recursive: true }); mkdirSync(join(f18, 'private'), { recursive: true });
  const run18 = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: f18, encoding: 'utf8' });
  const naExceptBring = ['who/name', 'who/credentials', 'who/years', 'who/story', 'who/photo', 'who/different', 'what/services', 'what/visit', 'what/for-whom', 'what/duration', 'what/cost', 'proof/reviews', 'proof/rating', 'proof/associations', 'reach/cta', 'reach/phone', 'reach/whatsapp', 'reach/hours', 'reach/response-time', 'reach/parking-arrival', 'where/address', 'where/map', 'where/directions', 'where/landmarks', 'where/area-served', 'questions/faq', 'questions/payment', 'questions/insurance', 'questions/first-visit-steps', 'legal/privacy', 'legal/terms', 'legal/regulator'];
  writeFileSync(join(f18, 'private/content-na.json'), JSON.stringify(Object.fromEntries(naExceptBring.map(k => [k, 'na']))));
  writeFileSync(join(f18, 'content/home.json'), JSON.stringify({ prep: 'What to have ready before our visit: clear driveway access for ladders.' }));
  let x = run18('check-content.mjs', '--src', 'content');
  t('F18: home-visit prep wording ("what to have ready before our visit") PASSES what/bring', x.status === 0, out(x));
  writeFileSync(join(f18, 'content/home.json'), JSON.stringify({ prep: 'Roof repairs across Leeds.' }));
  x = run18('check-content.mjs', '--src', 'content');
  t('F18 cheat: copy with no visit preparation wording STILL FAILS missing: what/bring', x.status === 1 && /missing: what\/bring/.test(out(x)), out(x));
}

// 44. Finding 19 & 21: --src private/export reads real exported HTML in check-brief & check-content (no silent fallback to content/)
{
  const f19 = join(dir, 'f19-src'); mkdirSync(join(f19, 'content'), { recursive: true }); mkdirSync(join(f19, 'docs'), { recursive: true }); mkdirSync(join(f19, 'private/export'), { recursive: true });
  const run19 = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: f19, encoding: 'utf8' });
  writeFileSync(join(f19, 'SCOPE.md'), 'Trade: roofing\n');
  writeFileSync(join(f19, 'docs/CLIENT-BRIEF.md'), '### Q: Details\nNorthside Roofing in Leeds. Phone 0113 496 0140.\n');
  writeFileSync(join(f19, 'content/home.json'), JSON.stringify({ copy: 'Northside Roofing in Leeds. Phone 0113 496 0140.' }));
  writeFileSync(join(f19, 'private/export/index.html'), '<html><body><p>We treat padel players in Leeds.</p></body></html>');
  let x = run19('check-brief.mjs', '--src', 'private/export', '--stage', 'handoff');
  t('F19 cheat: check-brief --src private/export catches unbriefed claim ("padel") in exported HTML even when content/ is clean', x.status === 1 && /padel/.test(out(x)) && /private[\\/]export/.test(out(x)), out(x));
  writeFileSync(join(f19, 'private/export/index.html'), '<html><body><p>Northside Roofing in Leeds. Phone 0113 496 0140. What to have ready before our visit.</p></body></html>');
  x = run19('check-brief.mjs', '--src', 'private/export', '--stage', 'handoff');
  t('F19: check-brief --src private/export PASSES when exported HTML matches brief', x.status === 0, out(x));
  x = run19('check-brief.mjs', '--src', 'private/missing-export', '--stage', 'handoff');
  t('F19 cheat: missing --src directory FAILS instead of silently falling back to content/', x.status === 1 && /no pages found/.test(out(x)), out(x));

  const naExceptBring19 = ['who/name', 'who/credentials', 'who/years', 'who/story', 'who/photo', 'who/different', 'what/services', 'what/visit', 'what/for-whom', 'what/duration', 'what/cost', 'proof/reviews', 'proof/rating', 'proof/associations', 'reach/cta', 'reach/phone', 'reach/whatsapp', 'reach/hours', 'reach/response-time', 'reach/parking-arrival', 'where/address', 'where/map', 'where/directions', 'where/landmarks', 'where/area-served', 'questions/faq', 'questions/payment', 'questions/insurance', 'questions/first-visit-steps', 'legal/privacy', 'legal/terms', 'legal/regulator'];
  writeFileSync(join(f19, 'private/content-na.json'), JSON.stringify(Object.fromEntries(naExceptBring19.map(k => [k, 'na']))));
  writeFileSync(join(f19, 'private/content-check.json'), '{"phase4":"keep"}\n');
  x = run19('check-content.mjs', '--src', 'private/export');
  t('F21: check-content --src private/export reads exported HTML and writes private/content-check-private-export.json without clobbering private/content-check.json', x.status === 0 && existsSync(join(f19, 'private/content-check-private-export.json')) && readFileSync(join(f19, 'private/content-check.json'), 'utf8') === '{"phase4":"keep"}\n', out(x));
  x = run19('check-content.mjs', '--src', 'private/missing-export');
  t('F21 cheat: check-content --src private/missing-export FAILS when no built HTML exists', x.status === 1 && /no built HTML pages found/.test(out(x)), out(x));
  const handoffCmdFile = join(S, '..', '..', '..', 'commands', 'handoff.md');
  if (existsSync(handoffCmdFile)) {
    const hm = readFileSync(handoffCmdFile, 'utf8');
    t('F19: commands/handoff.md runs handoff checks against --src private/export', /check-brief\.mjs --src private\/export --stage handoff/.test(hm) && /check-content\.mjs --src private\/export --out private\/content-check-final\.json/.test(hm));
  }
}

// 45. Finding 20: gate.mjs Phase 9 accepts "None." (with trailing period) under "## What we skipped and why"
{
  const f20 = join(dir, 'f20-none'); mkdirSync(join(f20, 'docs'), { recursive: true });
  const run20 = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: f20, encoding: 'utf8' });
  writeFileSync(join(f20, 'HANDOFF.md'), '# Handoff\n## Accepted findings\nNone\n## Assumptions\nNone\n## Open client items\nNone\n## Skipped or backfilled\nNone\n' + 'x'.repeat(200));
  writeFileSync(join(f20, 'docs/HANDOFF-MESSAGE.md'), 'Your Home page is ready to review. Please let us know if the look and wording feel right.\n');
  writeFileSync(join(f20, 'WORKFLOW.md'), '# W\n## What we skipped and why\nNone.\n## Held\n');
  let x = run20('gate.mjs', 'done', '9', '--approved', 'exp1', '--approved-quote', 'approved');
  t('F20: WORKFLOW.md "None." under What we skipped and why clears Phase 9 skipped check', !/What we skipped and why/.test(out(x)), out(x));
  writeFileSync(join(f20, 'WORKFLOW.md'), '# W\n## What we skipped and why\nSkipped lighthouse.\n## Held\n');
  x = run20('gate.mjs', 'done', '9', '--approved', 'exp1', '--approved-quote', 'approved');
  t('F20 cheat: real skipped item under What we skipped and why STILL FAILS Phase 9', /What we skipped and why" is not empty/.test(out(x)), out(x));
}

// 46b. Codex blocker: an in-scope page that is missing from the build fails check-links
{
  const cl = join(dir, 'cl-missing'); mkdirSync(join(cl, 'dist'), { recursive: true });
  writeFileSync(join(cl, 'SCOPE.md'), 'Scope: full\n'); writeFileSync(join(cl, 'SITEMAP.json'), JSON.stringify({ pages: [{ slug: '/' }, { slug: '/services', in_scope: true }, { slug: '/later', in_scope: false }] }));
  writeFileSync(join(cl, 'dist/index.html'), '<a href="tel:+9715">Call</a>');
  let x = spawnSync('node', [join(S, 'check-links.mjs')], { cwd: cl, encoding: 'utf8' });
  t('check-links FAILS: an in-scope page (/services) is missing from the build, even when nothing links to it', x.status === 1 && /\/services is in scope/.test(out(x)), out(x));
  mkdirSync(join(cl, 'dist/services'), { recursive: true }); writeFileSync(join(cl, 'dist/services/index.html'), '<p>ok</p>');
  x = spawnSync('node', [join(S, 'check-links.mjs')], { cwd: cl, encoding: 'utf8' });
  t('check-links PASSES once the in-scope page is built (an in_scope:false page need not be)', x.status === 0, out(x));
}

// 46. Finding 22 & 23: in_scope: false honoured in gate.mjs & check-links.mjs; stale pre-reopen receipts refused after pages-open
{
  const f22 = join(dir, 'f22-pages'); mkdirSync(join(f22, 'content'), { recursive: true }); mkdirSync(join(f22, 'dist/contact'), { recursive: true }); mkdirSync(join(f22, 'private/receipts'), { recursive: true });
  const run22 = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: f22, encoding: 'utf8' });
  writeFileSync(join(f22, 'AGENTS.md'), 'Stack: astro-static\nBuild output: dist\n');
  writeFileSync(join(f22, 'SCOPE.md'), 'Scope: full\n');
  writeFileSync(join(f22, 'SITEMAP.json'), JSON.stringify({ pages: [{ slug: '/', layout: 'home', in_scope: true, sections: [{ id: 'hero' }] }, { slug: '/contact/', layout: 'contact', in_scope: true, sections: [{ id: 'form' }] }, { slug: '/roof-repairs/', layout: 'service', in_scope: false, sections: [{ id: 'svc' }] }] }));
  writeFileSync(join(f22, 'SECTION-MAP.json'), JSON.stringify({ routes: { home: [{ section_id: 'hero', component: 'Hero', variant: 'a', source: 'new', mobile: 'stack', word_budget: 30, elements: ['h1'], visitor_question: 'what' }], contact: [{ section_id: 'form', component: 'Form', variant: 'a', source: 'new', mobile: 'stack', word_budget: 30, elements: ['form'], visitor_question: 'book' }] } }));
  writeFileSync(join(f22, 'content/site.json'), '{}');
  writeFileSync(join(f22, 'content/home.json'), '{}');
  writeFileSync(join(f22, 'content/contact.json'), '{}');
  writeFileSync(join(f22, 'RHYTHM.md'), '| page | section_id | surface | note |\n| --- | --- | --- | --- |\n| home | hero | dark | open |\n');
  writeFileSync(join(f22, 'private/REQUIRED-SECTIONS.md'), 'Sticky CTA: Get a free roof check\nDirections: n/a\nSigned off: yes\n');
  // Gate 6 status: only home + contact layouts (2 shapes + design-home + design-pages + extract-home + build + lint-tokens = 7), NOT service layout!
  let x = run22('gate.mjs', 'status');
  t('F22: Scope: full ignores in_scope:false pages when computing layoutShapes (0/7 instead of 0/8)', /6\. Build\s+receipts 0\/7/.test(out(x)), out(x));
  x = run22('gate.mjs', 'done', '4');
  t('F22: gate 4 checks in_scope:true pages only (does not complain about in_scope:false roof-repairs)', !/roof-repairs|content\/contact\.json/.test(out(x)), out(x));
  rmSync(join(f22, 'content/contact.json'));
  x = run22('gate.mjs', 'done', '4');
  t('F22 cheat: missing content file for an in_scope:true page (/contact/) STILL FAILS gate 4', /no content file for page "contact"/.test(out(x)), out(x));
  writeFileSync(join(f22, 'dist/index.html'), '<a href="/contact/">Contact</a>');
  writeFileSync(join(f22, 'dist/contact/index.html'), '<a href="/">Home</a>');
  x = run22('check-links.mjs');
  t('F22: check-links PASSES incremental :pages build with only in_scope:true routes', x.status === 0, out(x));
  writeFileSync(join(f22, 'dist/index.html'), '<a href="/roof-repairs/">Repairs</a>');
  x = run22('check-links.mjs');
  t('F22 cheat: linking to an in_scope:false page FAILS check-links', x.status === 1 && /roof-repairs/.test(out(x)), out(x));

  // Finding 23: stale pre-pages-open receipts refused on reopened phases 7, 8, 9 (and non-Home phase 6), while Home-only phase 6 receipts stay valid
  writeFileSync(join(f22, 'private/tools.json'), JSON.stringify({ seats: { gemini: { ok: true, status: 'ok' } } }));
  writeFileSync(join(f22, 'private/score-1.md'), 'Cohesion colour rhythm | 9 | ok\n');
  const oldAt = '2026-12-20T00:00:00.000Z', reopenAt = '2026-12-24T00:00:00.000Z', newAt = '2026-12-24T01:00:00.000Z';
  const mkRec = (seq, id, skill, command, extra = {}) => writeFileSync(join(f22, `private/receipts/${String(seq).padStart(3, '0')}-${skill}-${command}.json`), JSON.stringify({ id, seq, skill, command, mode: 'handoff', started: oldAt, ended: oldAt, reads: [], writes: [], status: 'ok', ...extra }));
  mkRec(1, 'impeccable-shape-home', 'impeccable', 'shape', { ranBy: 'gemini' });
  mkRec(2, 'impeccable-design-home', 'impeccable', 'design', { ranBy: 'gemini' });
  mkRec(3, 'impeccable-extract-home', 'impeccable', 'extract', { ranBy: 'gemini' });
  mkRec(4, 'build', 'smart-website', 'build', { mode: 'exec', execCommand: 'npm run build' });
  mkRec(5, 'score-1', 'smart-website', 'score');
  mkRec(6, 'impeccable-polish-finish', 'impeccable', 'polish', { ranBy: 'gemini' });
  mkRec(7, 'handoff', 'smart-website', 'handoff');
  const log23 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(ph => JSON.stringify({ event: 'done', phase: ph, at: oldAt, backfill: 'seed', predates: '0.6.0' }))
    .concat([4, 6, 7, 8, 9].map(ph => JSON.stringify({ event: 'reopen', phase: ph, at: reopenAt, note: 'pages-open' })))
    .concat([JSON.stringify({ event: 'pages-open', at: reopenAt, approvedQuote: 'ok', feedback: 'add contact' })]);
  writeFileSync(join(f22, 'private/phase-log.jsonl'), log23.join('\n') + '\n');
  x = run22('gate.mjs', 'done', '7');
  t('F23 cheat: stale pre-pages-open score-1 receipt is REFUSED on reopened gate 7', /receipt "score-1" predates the phase 7 reopen/.test(out(x)), out(x));
  x = run22('gate.mjs', 'done', '9', '--approved', 'exp1', '--approved-quote', 'ok');
  t('F23 cheat: stale pre-pages-open handoff receipt is REFUSED on reopened gate 9', /receipt "handoff" predates the phase 9 reopen/.test(out(x)), out(x));
  x = run22('gate.mjs', 'done', '6');
  t('F23: reopened gate 6 keeps Home-only receipts valid under pages-open while refusing stale build receipt', !/impeccable-(shape|design|extract)-home" predates/.test(out(x)) && /receipt "build" predates the phase 6 reopen/.test(out(x)), out(x));
  mkRec(8, 'build', 'smart-website', 'build', { mode: 'exec', execCommand: 'npm run build', started: newAt, ended: newAt });
  x = run22('gate.mjs', 'done', '6');
  t('F23: fresh post-pages-open build receipt is accepted on reopened gate 6', !/receipt "build" predates/.test(out(x)), out(x));
  // Log reopened phase 6 done so phaseDone(6) is true, then verify stale pre-pages-open impeccable-polish-finish is refused on gate 8
  writeFileSync(join(f22, 'private/phase-log.jsonl'), log23.concat([JSON.stringify({ event: 'done', phase: 6, at: newAt, backfill: 'seed', predates: '0.6.0' })]).join('\n') + '\n');
  x = run22('gate.mjs', 'done', '8');
  t('F23 cheat: stale pre-pages-open impeccable-polish-finish receipt is REFUSED on reopened gate 8', /receipt "impeccable-polish-finish" predates the phase 8 reopen/.test(out(x)), out(x));
}

// ================= 0.6.1 Ten-gate walk fixes round 3 (Findings 24-27 + full 0-9 -> pages-open -> reopened 4/6/7/8/9 regression) =================
// 47. Full Gates 0..9 (zero backfills) -> pages-open -> reopened 4, 6 (/contact/), 7, 8, 9 + Findings 24, 25, 26, 27 + anti-cheat checks
{
  const w3 = join(dir, 'walk-pages-e2e');
  for (const d of ['content', 'public/assets', 'src/styles', 'src/lib', 'src/layouts', 'src/pages', 'docs', 'private/mocks', 'private/export-shots', 'private/pass', 'private/stubs']) mkdirSync(join(w3, d), { recursive: true });
  const runW = (sc, ...a) => spawnSync('node', [join(S, sc), ...a], { cwd: w3, encoding: 'utf8' });
  const gW = (...a) => spawnSync('git', a, { cwd: w3, encoding: 'utf8' });
  const ww = (f, txt) => { mkdirSync(dirname(join(w3, f)), { recursive: true }); writeFileSync(join(w3, f), txt); };
  const nextSeqW = () => String(readdirSync(join(w3, 'private/receipts')).filter(f => /^\d+-/.test(f)).length + 1).padStart(3, '0');
  const seedLighthouse = () => {
    const seq = nextSeqW();
    const now = new Date().toISOString();
    ww(`private/receipts/${seq}-smart-website-lighthouse.json`, JSON.stringify({ id: 'lighthouse', seq: Number(seq), skill: 'smart-website', command: 'lighthouse', mode: 'exec', started: now, ended: now, reads: [], writes: [], status: 'ok', execCommand: 'npx lighthouse http://127.0.0.1:4000' }) + '\n');
  };
  // Local fixture stubs for external-browser/CLI checks so run-skill.mjs assigns real seq numbers and timestamps.
  ww('private/stubs/check-tools.mjs', "import { mkdirSync, writeFileSync } from 'node:fs'; mkdirSync('private', { recursive: true }); writeFileSync('private/tools.json', JSON.stringify({ seats: { gemini: { ok: true, status: 'ok' }, codex: { ok: true, status: 'ok' } } }) + '\\n');\n");
  ww('private/stubs/audit-page.mjs', "import { mkdirSync, writeFileSync } from 'node:fs'; const i = process.argv.indexOf('--out'); const d = i > -1 ? process.argv[i + 1] : 'private/audit-1'; mkdirSync(d + '/states', { recursive: true }); writeFileSync(d + '/report.json', JSON.stringify({ floor: { contrast: 'PASS' } }) + '\\n'); writeFileSync(d + '/states/hover.png', 'png');\n");
  ww('private/stubs/check-rhythm.mjs', "console.log('rhythm ok');\n");
  ww('private/stubs/check-buttons.mjs', "console.log('buttons ok');\n");

  const hasGit = gW('init', '-q').status === 0;
  if (hasGit) { gW('config', 'user.email', 'test@example.invalid'); gW('config', 'user.name', 'test'); }

  // ---- Phase 0: Setup ----
  ww('.gitignore', 'dist\nprivate\n');
  ww('AGENTS.md', 'Stack: astro-static\nBuild output: dist\nBefore writing or changing any content, read docs/CLIENT-BRIEF.md. Never invent facts. Where sources disagree, the client\'s form wins.\n');
  ww('CLAUDE.md', '@AGENTS.md\nBrief: docs/CLIENT-BRIEF.md\n');
  ww('WORKFLOW.md', '# Workflow\nLane: scratch\nCouncil seats: codex ok, gemini ok\nPreview project: york-plumb.pages.dev\n## Go-live flip\nRemove noindex.\n## What we skipped and why\nNone.\n## Held\nNone.\n\n## Change log\n');
  runW('state.mjs', 'init');
  let x = runW('run-skill.mjs', 'smart-website', 'tool-check', '--id', 'tool-check', '--exec', 'node private/stubs/check-tools.mjs', '--writes', 'private/tools.json');
  t('F24-27 walk: gate 0 tool-check receipt recorded', x.status === 0, out(x));
  x = runW('gate.mjs', 'done', '0');
  t('F24-27 walk: gate 0 closes cleanly', x.status === 0, out(x));

  // ---- Phase 1: Lane ----
  x = runW('run-skill.mjs', 'smart-website', 'lane', '--id', 'lane', '--exec', 'node ' + JSON.stringify(join(S, 'set-lane.mjs')) + ' scratch', '--writes', 'private/lane.txt');
  t('F24-27 walk: gate 1 lane receipt recorded', x.status === 0, out(x));
  x = runW('gate.mjs', 'done', '1', '--lane', 'scratch');
  t('F24-27 walk: gate 1 closes cleanly', x.status === 0, out(x));

  // ---- Phase 2: Research & Client Brief ----
  ww('docs/CLIENT-BRIEF.md', [
    '# Client Brief: York Valley Plumbing',
    '### Q: Business name and location',
    'York Valley Plumbing, family plumbers in York since 2012. Phone 01904 555 0140.',
    '### Q: Hours',
    'Monday to Friday 8:00am to 6:00pm. Closed Sunday.',
    '### Q: Services and guide prices',
    'Boiler repairs from £95, leak fixes from £85, and annual boiler servicing.',
    '### Q: Preparation',
    'Please have clear cupboard access ready before our visit.',
    '### Q: Payment',
    'We accept Visa and bank transfer.',
  ].join('\n') + '\n');
  ww('docs/onboarding.json', JSON.stringify({ business: 'York Valley Plumbing', city: 'York' }) + '\n');
  ww('brief.md', [
    '# Brief: York Valley Plumbing',
    '## Business\nYork Valley Plumbing serves homeowners across York with heating and plumbing work since 2012 [src: L3]. ' + 'Reliable local engineers covering central York and surrounding villages. '.repeat(4),
    '## Audience\nHomeowners and landlords in York needing prompt boiler repairs, leak detection and annual servicing. ' + 'Clear upfront guide prices without callout surprises. '.repeat(3),
    '## Services\nBoiler repairs from £95, leak fixes from £85, annual boiler servicing [src: L7].',
    '## Fees\nGuide prices start from £85 for leak fixes and £95 for boiler repairs [src: L7].',
    '## Hours\nMonday to Friday 8:00am to 6:00pm, closed Sunday [src: L5].',
    '## Main action\nGet a free quote by phone or online form.',
    '## Constraints\nNo made-up reviews, no medical claims, static fast site.',
    '## Assumptions\nNone.',
  ].join('\n\n') + '\n');
  ww('private/DIRECTION-BRIEF.md', '# Direction Brief\nHigh-contrast industrial trade site for York Valley Plumbing with clear phone CTA, upfront guide prices, clean section rhythm and readable mobile navigation. '.repeat(3) + '\n');
  runW('run-skill.mjs', '--begin', 'smart-website', 'research-competitors', '--id', 'research-competitors');
  ww('private/COMPETITORS.md', '# Competitors\n1. York Heat Co — dated table layout, slow mobile menu, hidden callout fees.\n2. Minster Boilers — stock photos, buried phone number, no guide prices.\n3. Ouse Plumbing — clean hero but broken contact form and tiny tap targets.\n');
  runW('run-skill.mjs', 'smart-website', 'research-competitors', '--id', 'research-competitors', '--writes', 'private/COMPETITORS.md');
  runW('cards.mjs', 'record', '--id', 'brief-end', '--question', 'Is this the end of the form?', '--options', 'Yes, that is all (Recommended) :: lock brief | No, more coming :: wait', '--answer', 'Yes, that is all');
  runW('run-skill.mjs', 'smart-website', 'brief-form', '--id', 'brief-form', '--exec', 'node ' + JSON.stringify(join(S, 'check-brief.mjs')) + ' --form', '--reads', 'docs/CLIENT-BRIEF.md', '--writes', 'private/brief-form.json');
  x = runW('gate.mjs', 'done', '2');
  t('F24-27 walk: gate 2 closes cleanly', x.status === 0, out(x));

  // ---- Phase 3: Style & Look ----
  runW('run-skill.mjs', '--begin', 'impeccable', 'init', '--id', 'impeccable-init-style');
  ww('PRODUCT.md', '# Product: York Valley Plumbing\nFast static website for York homeowners needing boiler repairs and leak fixes, built with clear guide prices, direct phone CTA and verified brief facts. '.repeat(2) + '\n');
  runW('run-skill.mjs', 'impeccable', 'init', '--id', 'impeccable-init-style', '--writes', 'PRODUCT.md', '--ran-by', 'gemini');
  runW('run-skill.mjs', '--begin', 'impeccable', 'shape', '--id', 'impeccable-shape-site');
  ww('private/style-sheet.html', '<!doctype html><html><body><h1>York Valley Plumbing Style Sheet</h1><p>Electric Loud palette and Saira/Barlow type scale.</p>' + '<span>swatch</span>'.repeat(40) + '</body></html>\n');
  runW('run-skill.mjs', 'impeccable', 'shape', '--id', 'impeccable-shape-site', '--writes', 'private/style-sheet.html', '--ran-by', 'gemini');
  runW('run-skill.mjs', '--begin', 'smart-website', 'style-sheet-image', '--id', 'style-sheet-image');
  ww('private/style-sheet.png', 'PNG' + '0'.repeat(1200));
  runW('run-skill.mjs', 'smart-website', 'style-sheet-image', '--id', 'style-sheet-image', '--writes', 'private/style-sheet.png');
  runW('cards.mjs', 'record', '--id', 'look-york', '--question', 'Which look fits York Valley Plumbing best?', '--options', 'Electric Loud (Recommended) :: bold purple/orange/teal trade look | Industrial Bold :: charcoal steel | Modern Minimal :: clean white', '--answer', 'Electric Loud');
  runW('cards.mjs', 'look', '--archetype', 'electric-loud', '--card', 'look-york', '--accent-hue', '#14B8A6', '--radius', '16px', '--hero-shape', 'full-bleed-illustration', '--neutral-temp', 'saturated');
  runW('run-skill.mjs', '--begin', 'impeccable', 'document', '--id', 'impeccable-document-style');
  ww('DESIGN.md', [
    '---',
    'name: York Valley Plumbing',
    'default-surface: paper',
    'tokens:',
    '  --s-purple: "#2B1454"',
    '  --s-purple-text: "#FFFFFF"',
    '  --s-purple-muted: "#D4C6F0"',
    '  --s-purple-border: "#4C2B87"',
    '  --s-purple-accent: "#F97316"',
    '  --s-teal: "#14B8A6"',
    '  --s-teal-text: "#0B1D1B"',
    '  --s-teal-muted: "#1E4540"',
    '  --s-teal-border: "#0D8A7C"',
    '  --s-teal-accent: "#2B1454"',
    '  --s-paper: "#FAF8FF"',
    '  --s-paper-text: "#1A102B"',
    '  --s-paper-muted: "#56496E"',
    '  --s-paper-border: "#DDD4F0"',
    '  --s-paper-accent: "#14B8A6"',
    '  --font-display: "Saira, sans-serif"',
    '  --font-body: "Barlow, sans-serif"',
    '  --radius-surface: "16px"',
    '  --radius-control: "12px"',
    '  --container: "1240px"',
    '  --space-1: "8px"',
    '  --space-4: "96px"',
    '---',
    '# Design System: York Valley Plumbing',
    'One card component: illustrated badge, title, 2 lines, single action.',
  ].join('\n') + '\n');
  runW('run-skill.mjs', 'impeccable', 'document', '--id', 'impeccable-document-style', '--writes', 'DESIGN.md', '--ran-by', 'gemini');
  runW('run-skill.mjs', 'smart-website', 'look-distinct', '--id', 'look-distinct', '--exec', 'node ' + JSON.stringify(join(S, 'check-distinct.mjs')), '--reads', 'DESIGN.md,private/LOOK.json', '--writes', 'docs/previous-looks.json');
  x = runW('gate.mjs', 'done', '3', '--approved', 'style-v1', '--approved-quote', 'approve style v1');
  t('F24-27 walk: gate 3 closes cleanly', x.status === 0, out(x));

  // ---- Phase 4: Plan (Home-first) ----
  const allNaW = ['who/name', 'who/credentials', 'who/years', 'who/story', 'who/photo', 'who/different', 'what/services', 'what/visit', 'what/for-whom', 'what/duration', 'what/cost', 'what/bring', 'proof/reviews', 'proof/rating', 'proof/associations', 'reach/cta', 'reach/phone', 'reach/whatsapp', 'reach/hours', 'reach/response-time', 'reach/parking-arrival', 'where/address', 'where/map', 'where/directions', 'where/landmarks', 'where/area-served', 'questions/faq', 'questions/payment', 'questions/insurance', 'questions/first-visit-steps', 'legal/privacy', 'legal/terms', 'legal/regulator'];
  ww('private/content-na.json', JSON.stringify(Object.fromEntries(allNaW.map(k => [k, 'na']))));
  ww('SCOPE.md', '# Scope\nScope: home-first\nTrade: plumbing\nCity: York\nMain action: Get a free quote\nGoals: fast static site with clear guide prices.\n');
  runW('run-skill.mjs', '--begin', 'smart-website', 'sitemap-builder', '--id', 'sitemap-builder');
  ww('SITEMAP.json', JSON.stringify({ pages: [{ slug: '/', layout: 'home', in_scope: true, sections: [{ id: 'hero' }, { id: 'footer' }] }, { slug: '/contact/', layout: 'contact', in_scope: false, sections: [{ id: 'contact-hero' }, { id: 'contact-form' }] }, { slug: '/boilers/', layout: 'service', in_scope: false, sections: [{ id: 'boilers-hero' }] }] }, null, 2) + '\n');
  runW('run-skill.mjs', 'smart-website', 'sitemap-builder', '--id', 'sitemap-builder', '--writes', 'SITEMAP.json');
  runW('run-skill.mjs', '--begin', 'smart-website', 'website-pass', '--id', 'website-pass');
  ww('content/site.json', JSON.stringify({ name: 'York Valley Plumbing', phone: '01904 555 0140', hours: 'Monday to Friday 8:00am to 6:00pm. Closed Sunday.', payment: 'Visa and bank transfer' }, null, 2) + '\n');
  ww('content/home.json', JSON.stringify({ headline: 'York Valley Plumbing in York since 2012', copy: 'Boiler repairs from £95 and leak fixes from £85. Clear cupboard access ready before our visit.' }, null, 2) + '\n');
  ww('SECTION-MAP.json', JSON.stringify({ routes: { home: [{ section_id: 'hero', component: 'Hero', variant: 'a', source: 'new', mobile: 'stack', surface: 'purple', word_budget: 40, elements: ['h1', 'p', 'cta'], visitor_question: 'what' }, { section_id: 'footer', component: 'Footer', variant: 'a', source: 'new', mobile: 'stack', surface: 'paper', word_budget: 30, elements: ['nav'], visitor_question: 'book' }] } }, null, 2) + '\n');
  ww('RHYTHM.md', 'Rhythm edges: open purple, close paper\n| page | section_id | surface | note |\n| --- | --- | --- | --- |\n| home | hero | purple | open |\n| home | footer | paper | close |\n');
  ww('private/REQUIRED-SECTIONS.md', 'Sticky CTA: Get a free quote\nDirections: n/a - mobile engineers\nSigned off: yes\n');
  runW('run-skill.mjs', 'smart-website', 'website-pass', '--id', 'website-pass', '--writes', 'content/site.json,content/home.json,SECTION-MAP.json,RHYTHM.md,private/REQUIRED-SECTIONS.md');
  runW('run-skill.mjs', 'smart-website', 'rhythm', '--id', 'rhythm', '--exec', 'node ' + JSON.stringify(join(S, 'check-cohesion.mjs')) + ' rhythm', '--reads', 'RHYTHM.md');
  runW('run-skill.mjs', 'smart-website', 'content-check', '--id', 'content-check', '--exec', 'node ' + JSON.stringify(join(S, 'check-content.mjs')) + ' --src content', '--reads', 'content/site.json,content/home.json', '--writes', 'private/content-check.json');
  x = runW('gate.mjs', 'done', '4');
  t('F24-27 walk: gate 4 closes cleanly', x.status === 0, out(x));

  // ---- Phase 5: Mocks & Assets ----
  runW('run-skill.mjs', 'smart-website', 'brief-check-mock', '--id', 'brief-check-mock', '--exec', 'node ' + JSON.stringify(join(S, 'check-brief.mjs')) + ' --src content --stage mock', '--reads', 'docs/CLIENT-BRIEF.md,content/site.json,content/home.json', '--writes', 'private/brief-check-mock.json');
  runW('run-skill.mjs', '--begin', 'smart-website', 'assets', '--id', 'assets');
  ww('public/assets/hero.svg', '<svg viewBox="0 0 100 100"><rect width="100" height="100"/></svg>\n');
  ww('private/ASSET-MANIFEST.json', JSON.stringify({ assets: [] }) + '\n');
  runW('run-skill.mjs', 'smart-website', 'assets', '--id', 'assets', '--reads', 'SECTION-MAP.json', '--writes', 'private/ASSET-MANIFEST.json,public/assets/hero.svg');
  runW('run-skill.mjs', '--begin', 'smart-website', 'mock-images', '--id', 'mock-images');
  ww('private/CUT-LOG.md', 'Cut extra carousel and redundant promo banner from the Home layout.\n');
  ww('private/rhythm-strip.png', 'png');
  ww('private/mocks/home-v1-1440.png', 'png1440');
  ww('private/mocks/home-v1-390.png', 'png390');
  runW('run-skill.mjs', 'smart-website', 'mock-images', '--id', 'mock-images', '--reads', 'RHYTHM.md,SECTION-MAP.json,content/home.json', '--writes', 'private/CUT-LOG.md,private/rhythm-strip.png,private/mocks/home-v1-1440.png,private/mocks/home-v1-390.png');
  runW('run-skill.mjs', '--begin', 'smart-website', 'approval', '--id', 'approval');
  runW('cards.mjs', 'record', '--id', 'mock-approval', '--question', 'Approve the Home mock?', '--options', 'Approve (Recommended) :: lock mocks | Revise :: redo', '--answer', 'Approve');
  runW('run-skill.mjs', 'smart-website', 'approval', '--id', 'approval', '--writes', 'private/cards/mock-approval.json');
  x = runW('gate.mjs', 'done', '5', '--approved', 'mock-v1', '--approved-quote', 'looks great');
  t('F24-27 walk: gate 5 closes cleanly', x.status === 0, out(x));

  // Verify Finding 27 baseline: before pages-open, phase 6 open prints /smart-website:home
  x = runW('state.mjs', 'show');
  t('F27 baseline: before pages-open, open phase 6 prints Next command: /smart-website:home', /Next command: \/smart-website:home\b/.test(out(x)), out(x));

  // ---- Phase 6: Build Home ----
  ww('package.json', JSON.stringify({ name: 'york-plumb', scripts: { build: 'node build.mjs' } }, null, 2) + '\n');
  ww('build.mjs', [
    "import { existsSync, mkdirSync, readFileSync, writeFileSync, cpSync } from 'node:fs';",
    "mkdirSync('dist/assets', { recursive: true });",
    "const site = JSON.parse(readFileSync('content/site.json', 'utf8'));",
    "const home = JSON.parse(readFileSync('content/home.json', 'utf8'));",
    "const nav = existsSync('src/pages/contact.astro') ? '<a href=\"/\">Home</a> <a href=\"/contact/\">Contact</a>' : '<a href=\"/\">Home</a>';",
    "writeFileSync('dist/index.html', `<!doctype html><html><body><nav>${nav}</nav><h1>${home.headline}</h1><p>${home.copy}</p><p>${site.phone} ${site.hours} ${site.payment}</p></body></html>`);",
    "if (existsSync('src/pages/contact.astro') && existsSync('content/contact.json')) {",
    "  const c = JSON.parse(readFileSync('content/contact.json', 'utf8'));",
    "  mkdirSync('dist/contact', { recursive: true });",
    "  writeFileSync('dist/contact/index.html', `<!doctype html><html><body><nav>${nav}</nav><h1>${c.headline}</h1><p>${c.copy}</p><p>${site.phone} ${site.hours}</p></body></html>`);",
    "}",
    "cpSync('public/assets/hero.svg', 'dist/assets/hero.svg');",
  ].join('\n') + '\n');
  runW('run-skill.mjs', '--begin', 'impeccable', 'shape', '--id', 'impeccable-shape-home');
  ww('private/SHAPE-home.md', '# Shape Home\nHero + Footer.\n');
  runW('run-skill.mjs', 'impeccable', 'shape', '--id', 'impeccable-shape-home', '--reads', 'DESIGN.md,SITEMAP.json,SECTION-MAP.json,RHYTHM.md,content/home.json', '--writes', 'private/SHAPE-home.md', '--ran-by', 'gemini');
  runW('run-skill.mjs', '--begin', 'impeccable', 'design', '--id', 'impeccable-design-home');
  ww('src/styles/site.css', 'body { background: var(--s-paper); color: var(--s-paper-text); font-family: var(--font-body); }\n');
  ww('src/lib/pass-touched.css', '.pass-marker { margin: var(--space-1); }\n');
  ww('src/layouts/Base.astro', '<html><body><slot /></body></html>\n');
  ww('src/pages/index.astro', '<main><h1>York Valley Plumbing</h1></main>\n');
  runW('run-skill.mjs', 'impeccable', 'design', '--id', 'impeccable-design-home', '--reads', 'DESIGN.md,SECTION-MAP.json,RHYTHM.md,content/site.json,content/home.json,private/SHAPE-home.md', '--writes', 'src/styles/site.css,src/lib/pass-touched.css,src/layouts/Base.astro,src/pages/index.astro', '--ran-by', 'gemini');
  runW('run-skill.mjs', '--begin', 'impeccable', 'extract', '--id', 'impeccable-extract-home');
  ww('src/styles/tokens.css', ':root { --s-purple: #2b1454; --s-purple-text: #ffffff; --s-purple-muted: #d4c6f0; --s-purple-border: #4c2b87; --s-purple-accent: #f97316; --s-teal: #14b8a6; --s-teal-text: #0b1d1b; --s-teal-muted: #1e4540; --s-teal-border: #0d8a7c; --s-teal-accent: #2b1454; --s-paper: #faf8ff; --s-paper-text: #1a102b; --s-paper-muted: #56496e; --s-paper-border: #ddd4f0; --s-paper-accent: #14b8a6; --font-display: Saira, sans-serif; --font-body: Barlow, sans-serif; --radius-surface: 16px; --radius-control: 12px; --container: 1240px; --space-1: 8px; --space-4: 96px; }\n');
  runW('run-skill.mjs', 'impeccable', 'extract', '--id', 'impeccable-extract-home', '--reads', 'DESIGN.md,src/styles/site.css', '--writes', 'src/styles/tokens.css', '--ran-by', 'gemini');
  runW('run-skill.mjs', 'smart-website', 'build', '--id', 'build', '--exec', 'npm run build', '--writes', 'dist/index.html');
  runW('run-skill.mjs', 'smart-website', 'lint-tokens', '--id', 'lint-tokens', '--exec', 'node ' + JSON.stringify(join(S, 'lint-tokens.mjs')));
  x = runW('gate.mjs', 'done', '6');
  t('F24-27 walk: gate 6 (Home) closes cleanly', x.status === 0, out(x));

  // ---- Phase 7: Score + :pass (Home) ----
  const scoreOk = 'Cohesion colour rhythm | 9 | ok\nCohesion spacing | 9 | ok\nCohesion type | 9 | ok\nCohesion card consistency | 9 | ok\nCohesion state coverage | 9 | ok\n';
  runW('run-skill.mjs', 'smart-website', 'audit-page-1', '--id', 'audit-page-1', '--exec', 'node private/stubs/audit-page.mjs --out private/audit-1', '--writes', 'private/audit-1/report.json');
  runW('run-skill.mjs', '--begin', 'impeccable', 'detect', '--id', 'detect-1');
  ww('private/detect-1.json', JSON.stringify({ findings: [] }) + '\n');
  runW('run-skill.mjs', 'impeccable', 'detect', '--id', 'detect-1', '--writes', 'private/detect-1.json', '--ran-by', 'gemini');
  runW('run-skill.mjs', '--begin', 'impeccable', 'critique', '--id', 'critique-1');
  ww('private/critique-1.md', '# Critique 1\nLooks clean.\n');
  runW('run-skill.mjs', 'impeccable', 'critique', '--id', 'critique-1', '--writes', 'private/critique-1.md', '--ran-by', 'gemini');
  runW('run-skill.mjs', '--begin', 'smart-website', 'score-1', '--id', 'score-1');
  ww('private/score-1.md', scoreOk);
  runW('run-skill.mjs', 'smart-website', 'score-1', '--id', 'score-1', '--writes', 'private/score-1.md');
  runW('run-skill.mjs', 'smart-website', 'check-rhythm-1', '--id', 'check-rhythm-1', '--exec', 'node private/stubs/check-rhythm.mjs');
  runW('run-skill.mjs', 'smart-website', 'check-buttons-1', '--id', 'check-buttons-1', '--exec', 'node private/stubs/check-buttons.mjs');
  runW('run-skill.mjs', 'smart-website', 'lint-tokens-1', '--id', 'lint-tokens-1', '--exec', 'node ' + JSON.stringify(join(S, 'lint-tokens.mjs')));
  runW('run-skill.mjs', 'smart-website', 'check-links-1', '--id', 'check-links-1', '--exec', 'node ' + JSON.stringify(join(S, 'check-links.mjs')), '--writes', 'private/check-links.json');
  runW('run-skill.mjs', 'smart-website', 'brief-check-prepass', '--id', 'brief-check-prepass', '--exec', 'node ' + JSON.stringify(join(S, 'check-brief.mjs')) + ' --src dist --stage prepass', '--writes', 'private/brief-check-prepass.json');
  for (const pre of ['critique', 'detect', 'audit']) {
    runW('run-skill.mjs', '--begin', 'impeccable', pre, '--id', `impeccable-${pre}-prepass`);
    ww(`private/prepass-${pre}.md`, `ok ${pre}\n`);
    runW('run-skill.mjs', 'impeccable', pre, '--id', `impeccable-${pre}-prepass`, '--writes', `private/prepass-${pre}.md`, '--ran-by', 'gemini');
  }
  const passCmds = ['typeset', 'layout', 'colorize', 'animate', 'delight', 'distill', 'adapt', 'optimize', 'polish'];
  for (const pc of passCmds) {
    runW('run-skill.mjs', '--begin', 'impeccable', pc, '--id', `impeccable-${pc}-pass`);
    ww(`private/pass/${pc}.patch`, '');
    ww(`private/pass/${pc}-before.png`, 'png');
    ww(`private/pass/${pc}-after.png`, 'png');
    ww(`private/pass/${pc}.json`, JSON.stringify({ command: pc, visible: false, noChange: true, samePictures: true, touchesContent: false, files: [] }) + '\n');
    runW('run-skill.mjs', 'impeccable', pc, '--id', `impeccable-${pc}-pass`, '--writes', `private/pass/${pc}.patch,private/pass/${pc}-before.png,private/pass/${pc}-after.png,private/pass/${pc}.json`, '--ran-by', 'gemini');
    runW('cards.mjs', 'decision', '--cmd', pc, '--decision', 'apply', '--auto');
  }
  runW('run-skill.mjs', 'smart-website', 'pass-decisions', '--id', 'pass-decisions', '--exec', 'node ' + JSON.stringify(join(S, 'cards.mjs')) + ' check-pass', '--writes', 'private/pass/decisions-check.json');
  // Simulate an applied :pass patch to src/lib/pass-touched.css (not rewritten by Phase 8, shipped in Home's Phase 9 export)
  ww('src/lib/pass-touched.css', '.pass-marker { margin: var(--space-1); padding: var(--space-1); }\n');
  x = runW('gate.mjs', 'done', '7');
  t('F24-27 walk: gate 7 (Home + :pass) closes cleanly', x.status === 0, out(x));

  // ---- Phase 8: Finish (Home) — polish edits public/assets & site.css, harden edits Base/index, clarify edits content/home.json & site.json ----
  runW('run-skill.mjs', '--begin', 'impeccable', 'polish', '--id', 'impeccable-polish-finish');
  ww('public/assets/hero.svg', '<svg width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100"/></svg>\n');
  ww('src/styles/site.css', 'body { background: var(--s-paper); color: var(--s-paper-text); font-family: var(--font-body); margin: 0; }\n');
  runW('run-skill.mjs', 'impeccable', 'polish', '--id', 'impeccable-polish-finish', '--writes', 'public/assets/hero.svg,src/styles/site.css', '--ran-by', 'gemini');
  runW('run-skill.mjs', '--begin', 'impeccable', 'harden', '--id', 'impeccable-harden-finish');
  ww('src/layouts/Base.astro', '<!doctype html><html lang="en"><body><slot /></body></html>\n');
  ww('src/pages/index.astro', '<main><h1>York Valley Plumbing</h1><p>Hardened</p></main>\n');
  runW('run-skill.mjs', 'impeccable', 'harden', '--id', 'impeccable-harden-finish', '--writes', 'src/layouts/Base.astro,src/pages/index.astro', '--ran-by', 'gemini');
  runW('run-skill.mjs', '--begin', 'impeccable', 'clarify', '--id', 'impeccable-clarify-finish');
  ww('content/home.json', JSON.stringify({ headline: 'York Valley Plumbing in York since 2012', copy: 'Boiler repairs from £95, leak fixes from £85. Please have clear cupboard access ready before our visit.' }, null, 2) + '\n');
  ww('content/site.json', JSON.stringify({ name: 'York Valley Plumbing', phone: '01904 555 0140', hours: 'Monday to Friday 8:00am to 6:00pm. Closed Sunday.', payment: 'Visa and bank transfer.' }, null, 2) + '\n');
  ww('src/pages/index.astro', '<main><h1>York Valley Plumbing</h1><p>Clarified</p></main>\n');
  runW('run-skill.mjs', 'impeccable', 'clarify', '--id', 'impeccable-clarify-finish', '--writes', 'content/home.json,content/site.json,src/pages/index.astro', '--ran-by', 'gemini');
  spawnSync('node', ['build.mjs'], { cwd: w3, encoding: 'utf8' });
  runW('run-skill.mjs', 'smart-website', 'brief-check-clarify', '--id', 'brief-check-clarify', '--exec', 'node ' + JSON.stringify(join(S, 'check-brief.mjs')) + ' --src dist --stage clarify', '--writes', 'private/brief-check-clarify.json');
  runW('run-skill.mjs', 'smart-website', 'lint-tokens-final', '--id', 'lint-tokens-final', '--exec', 'node ' + JSON.stringify(join(S, 'lint-tokens.mjs')));
  runW('run-skill.mjs', 'smart-website', 'check-links-final', '--id', 'check-links-final', '--exec', 'node ' + JSON.stringify(join(S, 'check-links.mjs')) + ' --out private/check-links-final.json', '--writes', 'private/check-links-final.json');
  runW('run-skill.mjs', '--begin', 'smart-website', 'checker', '--id', 'checker');
  ww('private/checker.md', 'pass\n');
  runW('run-skill.mjs', 'smart-website', 'checker', '--id', 'checker', '--writes', 'private/checker.md');
  seedLighthouse();
  runW('run-skill.mjs', '--begin', 'smart-website', 'contact-test', '--id', 'contact-test');
  ww('private/contact-test.json', '{"ok":true}\n');
  runW('run-skill.mjs', 'smart-website', 'contact-test', '--id', 'contact-test', '--writes', 'private/contact-test.json');
  if (hasGit) {
    gW('add', '-A'); gW('commit', '-q', '-m', 'home finish');
    x = runW('export-site.mjs');
    t('F24-27 walk: Home clean-checkout export succeeds', x.status === 0, out(x));
    ww('private/export-shots/home-1440.png', 'png');
    runW('run-skill.mjs', 'smart-website', 'export', '--id', 'export', '--exec', 'node ' + JSON.stringify(join(S, 'export-site.mjs')) + ' --record-checks --check checker=pass --check leftoverSweep=pass --check localSearch=pass --check lighthouse=pass --check contactRoute=pass', '--writes', 'private/EXPORT.json');
    x = runW('gate.mjs', 'done', '8');
    t('F24-27 walk: gate 8 (Home) closes cleanly', x.status === 0, out(x));

    // ---- Phase 9: Handoff (Home) ----
    ww('HANDOFF.md', '# Handoff\n## Accepted findings\nNone.\n## Assumptions\nNone.\n## Open client items\nNone.\n## Skipped or backfilled\nNone.\n' + 'Home page ready for review. '.repeat(10) + '\n');
    ww('docs/HANDOFF-MESSAGE.md', 'Your York Valley Plumbing Home page is ready to review. Please let us know if the copy and prices look right.\n');
    runW('run-skill.mjs', '--begin', 'smart-website', 'handoff', '--id', 'handoff');
    ww('private/handoff-done.txt', 'ok\n');
    runW('run-skill.mjs', 'smart-website', 'handoff', '--id', 'handoff', '--writes', 'HANDOFF.md,docs/HANDOFF-MESSAGE.md,private/handoff-done.txt');
    runW('run-skill.mjs', 'smart-website', 'brief-check-handoff', '--id', 'brief-check-handoff', '--exec', 'node ' + JSON.stringify(join(S, 'check-brief.mjs')) + ' --src private/export --stage handoff', '--writes', 'private/brief-check-handoff.json');
    runW('run-skill.mjs', 'smart-website', 'brief-coverage', '--id', 'brief-coverage', '--exec', 'node ' + JSON.stringify(join(S, 'check-brief.mjs')) + ' --coverage --src private/export --stage coverage --out private/brief-coverage.json', '--writes', 'private/brief-coverage.json');
    runW('run-skill.mjs', 'smart-website', 'content-check-final', '--id', 'content-check-final', '--exec', 'node ' + JSON.stringify(join(S, 'check-content.mjs')) + ' --src private/export --out private/content-check-final.json', '--writes', 'private/content-check-final.json');
    gW('add', 'HANDOFF.md', 'docs/HANDOFF-MESSAGE.md', 'WORKFLOW.md'); gW('commit', '-q', '-m', 'home handoff');
    x = runW('gate.mjs', 'done', '9', '--approved', 'home-export-1', '--approved-quote', 'Home approved');
    t('F24-27 walk: gate 9 (Home) closes cleanly', x.status === 0, out(x));

    // ---- pages-open ----
    x = runW('gate.mjs', 'pages-open', '--approved-quote', 'Home approved with client feedback', '--feedback', 'Add contact page next');
    t('F24-27 walk: pages-open succeeds cleanly', x.status === 0, out(x));

    // Finding 26: gate.mjs status must NOT count stale pre-reopen receipts on reopened phases 4, 6 (except HOME_KEEP 3), 7, 8, 9
    x = runW('gate.mjs', 'status');
    const stAfterOpen = out(x);
    t('F26: gate.mjs status does not count stale pre-reopen receipts after pages-open (4: 0/4, 6: 3/6, 7: 0/9, 8: 0/10, 9: 0/4)',
      /pending\s+4\..*receipts 0\/4/.test(stAfterOpen) &&
      /pending\s+6\..*receipts 3\/6/.test(stAfterOpen) &&
      /pending\s+7\..*receipts 0\/9/.test(stAfterOpen) &&
      /pending\s+8\..*receipts 0\/10/.test(stAfterOpen) &&
      /pending\s+9\..*receipts 0\/4/.test(stAfterOpen),
      stAfterOpen);

    // Finding 27: right after pages-open, phase 4 is open -> /smart-website:plan
    x = runW('state.mjs', 'show');
    t('F27: right after pages-open (phase 4 open), state.mjs prints Next command: /smart-website:plan', /Next command: \/smart-website:plan\b/.test(out(x)), out(x));

    // ---- Reopened Phase 4: Plan /contact/ ----
    runW('run-skill.mjs', '--begin', 'smart-website', 'sitemap-builder', '--id', 'sitemap-builder');
    ww('SITEMAP.json', JSON.stringify({ pages: [{ slug: '/', layout: 'home', in_scope: true, sections: [{ id: 'hero' }, { id: 'footer' }] }, { slug: '/contact/', layout: 'contact', in_scope: true, sections: [{ id: 'contact-hero' }, { id: 'contact-form' }] }, { slug: '/boilers/', layout: 'service', in_scope: false, sections: [{ id: 'boilers-hero' }] }] }, null, 2) + '\n');
    runW('run-skill.mjs', 'smart-website', 'sitemap-builder', '--id', 'sitemap-builder', '--writes', 'SITEMAP.json', '--reason', 'Add /contact/ after pages-open');
    runW('run-skill.mjs', '--begin', 'smart-website', 'website-pass', '--id', 'website-pass');
    ww('content/site.json', JSON.stringify({ name: 'York Valley Plumbing', phone: '01904 555 0140', hours: 'Monday to Friday 8:00am to 6:00pm. Closed Sunday.', payment: 'Visa and bank transfer.', nav: ['/', '/contact/'] }, null, 2) + '\n');
    ww('content/contact.json', JSON.stringify({ headline: 'Contact York Valley Plumbing', copy: 'Call 01904 555 0140 Monday to Friday 8:00am to 6:00pm.' }, null, 2) + '\n');
    ww('SECTION-MAP.json', JSON.stringify({ routes: { home: [{ section_id: 'hero', component: 'Hero', variant: 'a', source: 'new', mobile: 'stack', surface: 'purple', word_budget: 40, elements: ['h1', 'p', 'cta'], visitor_question: 'what' }, { section_id: 'footer', component: 'Footer', variant: 'a', source: 'new', mobile: 'stack', surface: 'paper', word_budget: 30, elements: ['nav'], visitor_question: 'book' }], contact: [{ section_id: 'contact-hero', component: 'ContactHero', variant: 'a', source: 'new', mobile: 'stack', surface: 'purple', word_budget: 25, elements: ['h1'], visitor_question: 'what' }, { section_id: 'contact-form', component: 'ContactForm', variant: 'a', source: 'new', mobile: 'stack', surface: 'paper', word_budget: 35, elements: ['h2', 'form'], visitor_question: 'book' }] } }, null, 2) + '\n');
    ww('RHYTHM.md', 'Rhythm edges: open purple, close paper\n| page | section_id | surface | note |\n| --- | --- | --- | --- |\n| home | hero | purple | open |\n| home | footer | paper | close |\n| contact | contact-hero | purple | open |\n| contact | contact-form | paper | close |\n');
    runW('run-skill.mjs', 'smart-website', 'website-pass', '--id', 'website-pass', '--writes', 'content/site.json,content/contact.json,SECTION-MAP.json,RHYTHM.md', '--reason', 'Plan /contact/ after pages-open');
    runW('run-skill.mjs', 'smart-website', 'rhythm', '--id', 'rhythm', '--exec', 'node ' + JSON.stringify(join(S, 'check-cohesion.mjs')) + ' rhythm', '--reads', 'RHYTHM.md');
    runW('run-skill.mjs', 'smart-website', 'content-check', '--id', 'content-check', '--exec', 'node ' + JSON.stringify(join(S, 'check-content.mjs')) + ' --src content', '--reads', 'content/site.json,content/home.json,content/contact.json', '--writes', 'private/content-check.json', '--reason', 'Re-check content with /contact/');
    x = runW('gate.mjs', 'done', '4');
    t('F24-27 walk: reopened gate 4 closes cleanly for /contact/', x.status === 0, out(x));

    // Finding 26 (with /contact/ added to SITEMAP): gate 6 status shows 3/7 (HOME_KEEP only, NOT stale build/lint-tokens)
    x = runW('gate.mjs', 'status');
    t('F26: after reopened gate 4 adds /contact/, gate 6 status shows 3/7 (HOME_KEEP only)', /DONE\s+4\..*receipts 4\/4/.test(out(x)) && /pending\s+6\..*receipts 3\/7/.test(out(x)), out(x));

    // Finding 27: phase 6 open after pages-open -> /smart-website:pages (not :home)
    x = runW('state.mjs', 'show');
    t('F27: after pages-open + reopened gate 4, state.mjs prints Next command: /smart-website:pages', /Next command: \/smart-website:pages\b/.test(out(x)) && !/Next command: \/smart-website:home\b/.test(out(x)), out(x));

    // Finding 24: check 6 and guard build stay OPEN because Home's Phase 8 polish/clarify receipts remain valid (phaseDone(6, atIso))
    x = runW('gate.mjs', 'check', '6');
    t('F24: gate.mjs check 6 OPENS after pages-open (Home Phase 8 polish/clarify receipts stay valid)', x.status === 0 && /GATE OPEN/.test(out(x)), out(x));
    x = runW('gate.mjs', 'guard', 'build');
    t('F24: gate.mjs guard build OPENS after pages-open (Home Phase 8 polish/clarify receipts stay valid)', x.status === 0 && /guard build open/.test(out(x)), out(x));

    // Finding 24 anti-cheat: running a NEW home:true command (polish-finish) BEFORE reopened gate 6 closes is still REFUSED
    runW('run-skill.mjs', '--begin', 'impeccable', 'polish', '--id', 'impeccable-polish-finish');
    ww('public/assets/hero.svg', '<svg width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100"/><circle r="1"/></svg>\n');
    x = runW('run-skill.mjs', 'impeccable', 'polish', '--id', 'impeccable-polish-finish', '--writes', 'public/assets/hero.svg', '--ran-by', 'gemini', '--reason', 'premature polish');
    t('F24 cheat: new impeccable-polish-finish while gate 6 is reopened is REFUSED by registry', x.status !== 0 && /gate 6 is not done/.test(out(x)), out(x));
    // Restore Home's polished hero.svg and clean pending file
    ww('public/assets/hero.svg', '<svg width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100"/></svg>\n');
    rmSync(join(w3, 'private/receipts/.pending-impeccable-polish-finish.json'), { force: true });

    // ---- Reopened Phase 6: Build /contact/ ----
    runW('run-skill.mjs', '--begin', 'impeccable', 'shape', '--id', 'impeccable-shape-contact');
    ww('private/SHAPE-contact.md', '# Shape Contact\nContact form and phone details.\n');
    runW('run-skill.mjs', 'impeccable', 'shape', '--id', 'impeccable-shape-contact', '--reads', 'DESIGN.md,SITEMAP.json,SECTION-MAP.json,RHYTHM.md,content/contact.json', '--writes', 'private/SHAPE-contact.md', '--ran-by', 'gemini');
    runW('run-skill.mjs', '--begin', 'impeccable', 'design', '--id', 'impeccable-design-pages');
    ww('src/pages/contact.astro', '<main><h1>Contact York Valley Plumbing</h1></main>\n');
    ww('src/layouts/Base.astro', '<!doctype html><html lang="en"><body><nav><a href="/">Home</a><a href="/contact/">Contact</a></nav><slot /></body></html>\n');
    runW('run-skill.mjs', 'impeccable', 'design', '--id', 'impeccable-design-pages', '--reads', 'DESIGN.md,SECTION-MAP.json,content/contact.json,private/SHAPE-contact.md', '--writes', 'src/pages/contact.astro,src/layouts/Base.astro', '--ran-by', 'gemini');
    runW('run-skill.mjs', 'smart-website', 'build', '--id', 'build', '--exec', 'npm run build', '--writes', 'dist/index.html,dist/contact/index.html', '--reason', 'Build Home and /contact/');
    runW('run-skill.mjs', 'smart-website', 'lint-tokens', '--id', 'lint-tokens', '--exec', 'node ' + JSON.stringify(join(S, 'lint-tokens.mjs')));

    // Finding 25 anti-cheat A: hand-edit content/home.json without a receipt -> done 6 & check 6 & guard build MUST FAIL
    const cleanHomeJson = readFileSync(join(w3, 'content/home.json'), 'utf8');
    ww('content/home.json', JSON.stringify({ headline: 'CHEAT HAND EDIT', copy: 'Tampered without receipt.' }) + '\n');
    x = runW('gate.mjs', 'done', '6');
    t('F25 cheat A: hand-editing content/home.json after reopen FAILS done 6', x.status === 1 && /content\/home\.json/.test(out(x)), out(x));
    x = runW('gate.mjs', 'guard', 'build');
    t('F25 cheat A: hand-editing content/home.json after reopen FAILS guard build', x.status === 1 && /content\/home\.json/.test(out(x)), out(x));
    ww('content/home.json', cleanHomeJson);
    { const dcPath = join(w3, 'private/pass/decisions-check.json'); const dcSave = readFileSync(dcPath, 'utf8'); writeFileSync(dcPath, JSON.stringify({ ok: true, decisions: { forged: 'apply' } }));
      x = runW('gate.mjs', 'done', '6'); t('Codex blocker: a hand-written decisions-check.json (ok:true) after Home gate 7 no longer counts as Home pass proof', /pass proof is not valid|changed after Home gate 7/.test(out(x)), out(x)); writeFileSync(dcPath, dcSave); }

    // Finding 25 anti-cheat B: hand-edit src/pages/index.astro (a HOME_KEEP output never touched by reopened Phase 6) -> done 6 MUST FAIL
    const cleanHomeAstro = readFileSync(join(w3, 'src/pages/index.astro'), 'utf8');
    ww('src/pages/index.astro', '<main><h1>CHEAT TAMPER HOME ASTRO</h1></main>\n');
    x = runW('gate.mjs', 'done', '6');
    t('F25 cheat B: hand-editing src/pages/index.astro without a receipt FAILS done 6', x.status === 1 && /impeccable-design-home.*src\/pages\/index\.astro/.test(out(x)), out(x));
    ww('src/pages/index.astro', cleanHomeAstro);

    // Finding 25 anti-cheat C: hand-edit src/lib/pass-touched.css (differs from Home exportCommit) -> done 6 MUST FAIL
    const cleanPassCss = readFileSync(join(w3, 'src/lib/pass-touched.css'), 'utf8');
    ww('src/lib/pass-touched.css', '.pass-marker { margin: 999px; }\n');
    x = runW('gate.mjs', 'done', '6');
    t('F25 cheat C: hand-editing :pass-modified file after Home export FAILS done 6', x.status === 1 && /impeccable-design-home.*src\/lib\/pass-touched\.css/.test(out(x)), out(x));
    ww('src/lib/pass-touched.css', cleanPassCss);

    // Finding 25 anti-cheat D: hand-edit SITEMAP.json after reopened sitemap-builder -> done 6 MUST FAIL
    const cleanSitemap = readFileSync(join(w3, 'SITEMAP.json'), 'utf8');
    ww('SITEMAP.json', cleanSitemap.replace('boilers-hero', 'boilers-tampered'));
    x = runW('gate.mjs', 'done', '6');
    t('F25 cheat D: hand-editing SITEMAP.json without a new sitemap-builder receipt FAILS done 6', x.status === 1 && /SITEMAP\.json/.test(out(x)), out(x));
    ww('SITEMAP.json', cleanSitemap);

    // Finding 25 honest close: HOME_KEEP accepts Phase 4 sitemap/website-pass updates, Phase 8 polish/harden/clarify updates, Phase 7 :pass export commit, and Phase 6 design-pages updates
    x = runW('gate.mjs', 'done', '6');
    t('F25: reopened gate 6 CLOSES cleanly with HOME_KEEP receipts preserved and /contact/ built', x.status === 0 && /logged: phase 6/.test(out(x)), out(x));

    // ---- Reopened Phase 7: Score Round 2 (no :pass needed) ----
    x = runW('gate.mjs', 'check', '7');
    t('F24-27 walk: reopened gate 7 opens cleanly', x.status === 0, out(x));
    runW('run-skill.mjs', 'smart-website', 'audit-page-2', '--id', 'audit-page-2', '--exec', 'node private/stubs/audit-page.mjs --out private/audit-2', '--writes', 'private/audit-2/report.json');
    runW('run-skill.mjs', '--begin', 'impeccable', 'detect', '--id', 'detect-2');
    ww('private/detect-2.json', JSON.stringify({ findings: [] }) + '\n');
    runW('run-skill.mjs', 'impeccable', 'detect', '--id', 'detect-2', '--writes', 'private/detect-2.json', '--ran-by', 'gemini');
    runW('run-skill.mjs', '--begin', 'impeccable', 'critique', '--id', 'critique-2');
    ww('private/critique-2.md', '# Critique 2\nContact page matches Home.\n');
    runW('run-skill.mjs', 'impeccable', 'critique', '--id', 'critique-2', '--writes', 'private/critique-2.md', '--ran-by', 'gemini');
    runW('run-skill.mjs', '--begin', 'smart-website', 'score-2', '--id', 'score-2');
    ww('private/score-2.md', scoreOk);
    runW('run-skill.mjs', 'smart-website', 'score-2', '--id', 'score-2', '--writes', 'private/score-2.md');
    runW('run-skill.mjs', 'smart-website', 'check-rhythm-2', '--id', 'check-rhythm-2', '--exec', 'node private/stubs/check-rhythm.mjs');
    runW('run-skill.mjs', 'smart-website', 'check-buttons-2', '--id', 'check-buttons-2', '--exec', 'node private/stubs/check-buttons.mjs');
    runW('run-skill.mjs', 'smart-website', 'lint-tokens-2', '--id', 'lint-tokens-2', '--exec', 'node ' + JSON.stringify(join(S, 'lint-tokens.mjs')));
    runW('run-skill.mjs', 'smart-website', 'check-links-2', '--id', 'check-links-2', '--exec', 'node ' + JSON.stringify(join(S, 'check-links.mjs')) + ' --out private/check-links-2.json', '--writes', 'private/check-links-2.json');
    runW('run-skill.mjs', 'smart-website', 'brief-check-prepass', '--id', 'brief-check-prepass', '--exec', 'node ' + JSON.stringify(join(S, 'check-brief.mjs')) + ' --src dist --stage prepass', '--writes', 'private/brief-check-prepass.json', '--reason', 'Re-check brief with /contact/');
    x = runW('gate.mjs', 'done', '7');
    t('F24-27 walk: reopened gate 7 closes cleanly for /contact/ without re-running :pass', x.status === 0, out(x));

    // ---- Reopened Phase 8: Finish (Home + /contact/) ----
    x = runW('gate.mjs', 'check', '8');
    t('F24-27 walk: reopened gate 8 opens cleanly', x.status === 0, out(x));
    runW('run-skill.mjs', '--begin', 'impeccable', 'polish', '--id', 'impeccable-polish-finish');
    ww('src/styles/site.css', 'body { background: var(--s-paper); color: var(--s-paper-text); font-family: var(--font-body); margin: 0; padding: 0; }\n');
    runW('run-skill.mjs', 'impeccable', 'polish', '--id', 'impeccable-polish-finish', '--writes', 'src/styles/site.css', '--ran-by', 'gemini', '--reason', 'Polish /contact/ styles');
    runW('run-skill.mjs', '--begin', 'impeccable', 'harden', '--id', 'impeccable-harden-finish');
    ww('src/pages/contact.astro', '<main><h1>Contact York Valley Plumbing</h1><p>Hardened form</p></main>\n');
    runW('run-skill.mjs', 'impeccable', 'harden', '--id', 'impeccable-harden-finish', '--writes', 'src/pages/contact.astro', '--ran-by', 'gemini', '--reason', 'Harden /contact/');
    runW('run-skill.mjs', '--begin', 'impeccable', 'clarify', '--id', 'impeccable-clarify-finish');
    ww('content/contact.json', JSON.stringify({ headline: 'Contact York Valley Plumbing in York', copy: 'Call 01904 555 0140 Monday to Friday 8:00am to 6:00pm.' }, null, 2) + '\n');
    runW('run-skill.mjs', 'impeccable', 'clarify', '--id', 'impeccable-clarify-finish', '--writes', 'content/contact.json', '--ran-by', 'gemini', '--reason', 'Clarify /contact/ copy');
    spawnSync('node', ['build.mjs'], { cwd: w3, encoding: 'utf8' });
    runW('run-skill.mjs', 'smart-website', 'brief-check-clarify', '--id', 'brief-check-clarify', '--exec', 'node ' + JSON.stringify(join(S, 'check-brief.mjs')) + ' --src dist --stage clarify', '--writes', 'private/brief-check-clarify.json', '--reason', 'Clarify brief check with /contact/');
    runW('run-skill.mjs', 'smart-website', 'lint-tokens-final', '--id', 'lint-tokens-final', '--exec', 'node ' + JSON.stringify(join(S, 'lint-tokens.mjs')));
    runW('run-skill.mjs', 'smart-website', 'check-links-final', '--id', 'check-links-final', '--exec', 'node ' + JSON.stringify(join(S, 'check-links.mjs')) + ' --out private/check-links-final.json', '--writes', 'private/check-links-final.json', '--reason', 'Final links with /contact/');
    runW('run-skill.mjs', '--begin', 'smart-website', 'checker', '--id', 'checker');
    ww('private/checker.md', 'pass with contact\n');
    runW('run-skill.mjs', 'smart-website', 'checker', '--id', 'checker', '--writes', 'private/checker.md', '--reason', 'Re-check with /contact/');
    seedLighthouse();
    runW('run-skill.mjs', '--begin', 'smart-website', 'contact-test', '--id', 'contact-test');
    ww('private/contact-test.json', '{"ok":true,"page":"/contact/"}\n');
    runW('run-skill.mjs', 'smart-website', 'contact-test', '--id', 'contact-test', '--writes', 'private/contact-test.json', '--reason', 'Test /contact/ form');
    gW('add', '-A'); gW('commit', '-q', '-m', 'pages contact finish');
    x = runW('export-site.mjs');
    const exp2 = existsSync(join(w3, 'private/EXPORT.json')) ? JSON.parse(readFileSync(join(w3, 'private/EXPORT.json'), 'utf8')) : null;
    t('F24-27 walk: reopened clean-checkout export includes both / and /contact/', x.status === 0 && exp2 && exp2.routes.includes('index.html') && exp2.routes.includes('contact/index.html'), out(x) + JSON.stringify(exp2));
    ww('private/export-shots/contact-1440.png', 'png');
    runW('run-skill.mjs', 'smart-website', 'export', '--id', 'export', '--exec', 'node ' + JSON.stringify(join(S, 'export-site.mjs')) + ' --record-checks --check checker=pass --check leftoverSweep=pass --check localSearch=pass --check lighthouse=pass --check contactRoute=pass', '--writes', 'private/EXPORT.json', '--reason', 'Record checks for Home + /contact/ export');
    x = runW('gate.mjs', 'done', '8');
    t('F24-27 walk: reopened gate 8 closes cleanly', x.status === 0, out(x));

    // ---- Reopened Phase 9: Handoff (Home + /contact/) ----
    x = runW('gate.mjs', 'check', '9');
    t('F24-27 walk: reopened gate 9 opens cleanly', x.status === 0, out(x));
    ww('HANDOFF.md', '# Handoff (Home + Contact)\n## Accepted findings\nNone.\n## Assumptions\nNone.\n## Open client items\nNone.\n## Skipped or backfilled\nNone.\n' + 'Home and Contact pages ready for review. '.repeat(8) + '\n');
    ww('docs/HANDOFF-MESSAGE.md', 'Your York Valley Plumbing Home and Contact pages are ready to review. Please let us know if everything looks right.\n');
    runW('run-skill.mjs', '--begin', 'smart-website', 'handoff', '--id', 'handoff');
    ww('private/handoff-done.txt', 'ok pages\n');
    runW('run-skill.mjs', 'smart-website', 'handoff', '--id', 'handoff', '--writes', 'HANDOFF.md,docs/HANDOFF-MESSAGE.md,private/handoff-done.txt', '--reason', 'Handoff with /contact/');
    runW('run-skill.mjs', 'smart-website', 'brief-check-handoff', '--id', 'brief-check-handoff', '--exec', 'node ' + JSON.stringify(join(S, 'check-brief.mjs')) + ' --src private/export --stage handoff', '--writes', 'private/brief-check-handoff.json', '--reason', 'Brief check with /contact/');
    runW('run-skill.mjs', 'smart-website', 'brief-coverage', '--id', 'brief-coverage', '--exec', 'node ' + JSON.stringify(join(S, 'check-brief.mjs')) + ' --coverage --src private/export --stage coverage --out private/brief-coverage.json', '--writes', 'private/brief-coverage.json', '--reason', 'Coverage check with /contact/');
    runW('run-skill.mjs', 'smart-website', 'content-check-final', '--id', 'content-check-final', '--exec', 'node ' + JSON.stringify(join(S, 'check-content.mjs')) + ' --src private/export --out private/content-check-final.json', '--writes', 'private/content-check-final.json', '--reason', 'Content check with /contact/');
    gW('add', 'HANDOFF.md', 'docs/HANDOFF-MESSAGE.md', 'WORKFLOW.md'); gW('commit', '-q', '-m', 'pages contact handoff');
    x = runW('gate.mjs', 'done', '9', '--approved', 'pages-export-2', '--approved-quote', 'Home and contact approved');
    t('F24-27 walk: reopened gate 9 closes cleanly', x.status === 0, out(x));

    x = runW('gate.mjs', 'guard', 'merge');
    t('F24-27 walk: gate.mjs guard merge OPENS after full 0-9 + pages-open + reopened 4/6/7/8/9 walk', x.status === 0 && /guard merge open/.test(out(x)), out(x));
    x = runW('gate.mjs', 'export-check');
    t('F24-27 walk: gate.mjs export-check PASSES on the final Home + /contact/ export', x.status === 0, out(x));
    x = runW('state.mjs', 'show');
    t('F24-27 walk: state.mjs show reports all gates done after reopened gate 9', /Next command: \/smart-website:status \(all gates done\)/.test(out(x)), out(x));

    // Post-reopen cheat: hand-edit content/home.json after closing gate 9 -> guard merge MUST FAIL
    ww('content/home.json', JSON.stringify({ headline: 'POST-9 CHEAT', copy: 'Tampered after gate 9.' }) + '\n');
    x = runW('gate.mjs', 'guard', 'merge');
    t('F24-27 cheat: hand-editing content/home.json after reopened gate 9 FAILS guard merge', x.status === 1 && /content\/home\.json/.test(out(x)), out(x));
  }
}

rmSync(dir, { recursive: true, force: true });
console.log(fails ? `\n${fails} expectation(s) failed` : '\nall selftests passed'); process.exit(fails ? 1 : 0);
