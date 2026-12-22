#!/usr/bin/env node
// Self test for the gates (run it after any change to scripts/: `node scripts/selftest.mjs`). Builds a throwaway project in a temp folder and
// tries to cheat every door. Every cheat must fail; the honest path must pass. Exit 1 if any expectation is wrong.
import { utimesSync, mkdtempSync, writeFileSync, mkdirSync, readFileSync, existsSync, rmSync, chmodSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const S = dirname(fileURLToPath(import.meta.url)); const dir = mkdtempSync(join(tmpdir(), 'sw-selftest-'));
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
for (const c of NINE.filter(x => x !== 'optimize')) { card(`dec-${c}`, `${c}: apply it?`, 'Apply it (Recommended) :: change lands | Skip it :: nothing changes', c === 'delight' ? 'Skip it' : 'Apply it'); run('cards.mjs', 'decision', '--cmd', c, '--decision', c === 'delight' ? 'skip' : 'apply', '--card', `dec-${c}`); }
w('private/pass/delight.patch', 'diff --git a b\nchanged by a re-run\n'); r = run('cards.mjs', 'check-pass'); t('a decision given for an older patch is refused after a re-run (new patch, new answer)', r.status === 1 && /different patch/.test(out(r)), out(r)); w('private/pass/delight.patch', 'diff --git a b\n');
{ const pf = join(dir, 'private/pass/delight.patch'); const fut = new Date(Date.now() + 120000); utimesSync(pf, fut, fut); r = run('cards.mjs', 'decision', '--cmd', 'delight', '--decision', 'apply', '--card', 'dec-delight'); t('a card recorded BEFORE the current patch was made cannot answer it', r.status !== 0 && /recorded before/.test(out(r)), out(r)); const back = new Date(); utimesSync(pf, back, back); }
r = run('cards.mjs', 'decision', '--cmd', 'polish', '--decision', 'apply', '--card', 'dec-delight'); t('one card cannot answer two proposals', r.status !== 0 && /one card per proposal/.test(out(r)), out(r));
r = run('cards.mjs', 'check-pass'); t('check-pass PASSES once every proposal has its card and decision (applied and skipped are recorded)', r.status === 0 && /delight=skip/.test(out(r)), out(r));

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
w('dist/index.html', '<a href="#top">Top</a><a href="tel:+9715">Call</a>'); r = run('check-links.mjs'); t('check-links PASSES when every link is a built page in SITEMAP.json', r.status === 0, out(r));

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

// 21. the export is tied to the build and the commit (export-site.mjs, gate 8, release)
{
  const ed = join(dir, 'exp'); mkdirSync(join(ed, 'dist'), { recursive: true }); writeFileSync(join(ed, 'dist/index.html'), '<html>v1</html>'); writeFileSync(join(ed, 'AGENTS.md'), 'Stack: astro-static\n');
  const ex2 = (...a) => spawnSync('node', [join(S, 'export-site.mjs'), ...a], { cwd: ed, encoding: 'utf8' });
  const g2 = (...a) => spawnSync('git', a, { cwd: ed, encoding: 'utf8' });
  let x = ex2('--verify'); t('export --verify refuses when no export was cut', x.status === 1, out(x));
  x = ex2('--check', 'checker=pass'); t('export-site cuts a record with a digest', x.status === 0 && JSON.parse(readFileSync(join(ed, 'private/EXPORT.json'), 'utf8')).digest.length === 64, out(x));
  x = ex2('--verify'); t('export --verify passes on the same build', x.status === 0, out(x));
  writeFileSync(join(ed, 'dist/index.html'), '<html>v2</html>'); x = ex2('--verify'); t('a build changed after the export was cut FAILS the verify', x.status === 1 && /not the export/.test(out(x)), out(x));
  x = ex2(); t('a re-cut export resets the check results (they belonged to the old build)', x.status === 0 && !JSON.parse(readFileSync(join(ed, 'private/EXPORT.json'), 'utf8')).checks.checker, out(x));
  if (g2('init', '-q').status === 0) {
    g2('config', 'user.email', 'a@b.c'); g2('config', 'user.name', 'a'); writeFileSync(join(ed, '.gitignore'), 'dist\nprivate\n'); writeFileSync(join(ed, 'src.txt'), 'one'); g2('add', '-A'); g2('commit', '-q', '-m', 'one');
    writeFileSync(join(ed, 'src.txt'), 'two'); x = ex2(); t('an export is refused while the source is not committed', x.status === 1 && /not committed/.test(out(x)), out(x));
    g2('commit', '-qam', 'two'); { const later = new Date(Date.now() + 60000); utimesSync(join(ed, 'src.txt'), later, later); x = ex2(); t('a build older than the committed source is refused (stale build under a new commit)', x.status === 1 && /older than src\.txt/.test(out(x)), out(x)); const now2 = new Date(Date.now() + 120000); utimesSync(join(ed, 'dist/index.html'), now2, now2); } x = ex2(); t('a committed source is exported with its commit', x.status === 0 && JSON.parse(readFileSync(join(ed, 'private/EXPORT.json'), 'utf8')).commit.length === 40, out(x));
    writeFileSync(join(ed, 'src.txt'), 'three'); g2('commit', '-qam', 'three'); x = ex2('--verify'); t('a new commit after the export FAILS the verify (the export names its commit)', x.status === 1 && /HEAD is/.test(out(x)), out(x));
  }
  const rg = spawnSync('node', [join(S, 'gate.mjs'), 'export-check'], { cwd: ed, encoding: 'utf8' }); t('gate export-check (the release check) names the stale commit', rg.status === 1 && /HEAD is/.test(out(rg)), out(rg));
  g2('commit', '-q', '--allow-empty', '-m', 'x'); const e2 = ex2(); const rg2 = spawnSync('node', [join(S, 'gate.mjs'), 'export-check'], { cwd: ed, encoding: 'utf8' }); t('a fresh export of the checked-out commit is fine but nothing is released without Hadi\'s logged approval of it', e2.status === 0 && rg2.status === 1 && /approval of an export is not logged/.test(out(rg2)) && !/changed after|HEAD is/.test(out(rg2)), out(e2) + out(rg2)); writeFileSync(join(ed, 'dist/index.html'), '<html>changed</html>'); const rg3 = spawnSync('node', [join(S, 'gate.mjs'), 'export-check'], { cwd: ed, encoding: 'utf8' }); t('and fails when the build output changes after the export', rg3.status === 1 && /changed after the export was cut/.test(out(rg3)), out(rg3));
  { writeFileSync(join(ed, 'dist/index.html'), '<html>v2</html>'); const e3 = ex2(); writeFileSync(join(ed, 'HANDOFF.md'), 'h'); g2('add', 'HANDOFF.md'); g2('commit', '-qm', 'handoff'); const v1 = ex2('--verify'); t('a commit that only adds the hand-off paper does not break the export', e3.status === 0 && v1.status === 0, out(e3) + out(v1)); writeFileSync(join(ed, 'src.txt'), 'four'); g2('commit', '-qam', 'code'); const v2 = ex2('--verify'); t('but a commit that changes code does', v2.status === 1, out(v2)); }
}

// 22. run-impeccable.mjs: :pass runs in a THROWAWAY checkout, the project is untouched, no visible difference needs no card (needs Playwright; fake runner)
{
  const pw2 = spawnSync('node', ['-e', "require('playwright')"], { cwd: dir, encoding: 'utf8' });
  if (pw2.status !== 0) console.log('SKIP  run-impeccable (playwright is not installed here)');
  else {
    const pd = join(dir, 'passproj'); mkdirSync(join(pd, 'src'), { recursive: true }); mkdirSync(join(pd, 'private'), { recursive: true });
    writeFileSync(join(pd, 'package.json'), JSON.stringify({ name: 'p', scripts: { build: 'node build.mjs', prebuild: 'node .smart-website/guard.mjs' } })); mkdirSync(join(pd, '.smart-website'), { recursive: true }); writeFileSync(join(pd, '.smart-website/guard.mjs'), 'process.exit(process.env.CI ? 0 : 1);\n'); writeFileSync(join(pd, 'build.mjs'), "import { cpSync, mkdirSync } from 'node:fs'; mkdirSync('dist', { recursive: true }); cpSync('src/index.html', 'dist/index.html');\n");
    writeFileSync(join(pd, 'src/index.html'), '<html><body>\n<h1 style="color:#111">Hello</h1>\n<!-- note -->\n</body></html>'); writeFileSync(join(pd, 'AGENTS.md'), 'Stack: astro-static\n');
    writeFileSync(join(pd, 'fake-runner.mjs'), "import { readFileSync, writeFileSync } from 'node:fs'; const p = readFileSync(process.argv[2], 'utf8'); const f = 'src/index.html'; let h = readFileSync(f, 'utf8'); if (/\\/impeccable typeset/.test(p)) h = h.replace('#111', '#c00'); else h = h.replace('<!-- note -->', '<!-- note 2 -->'); writeFileSync(f, h);\n");
    writeFileSync(join(pd, 'private/tools.json'), JSON.stringify({ seats: { gemini: { ok: true, status: 'ok' }, codex: { ok: true, status: 'ok' } } })); writeFileSync(join(pd, 'private/phase-log.jsonl'), JSON.stringify({ event: 'done', phase: 6 }) + '\n');
    const before = readFileSync(join(pd, 'src/index.html'), 'utf8');
    const ri = (...a) => spawnSync('node', [join(S, 'run-impeccable.mjs'), ...a], { cwd: pd, encoding: 'utf8', timeout: 240000, env: { ...process.env, SW_SELFTEST: '1', SW_RUNNER_CMD: JSON.stringify(['node', join(pd, 'fake-runner.mjs')]) } });
    let x = ri('--cmd', 'delight', '--stage', 'style'); t('run-impeccable refuses a command at a stage it may not run at', x.status !== 0 && /may not run at stage/.test(out(x)), out(x));
    x = ri('--cmd', 'typeset', '--stage', 'pass'); t('a pass runs in a throwaway copy and makes a receipt (ran by the recorded runner)', x.status === 0 && /receipt \d+: impeccable-typeset-pass ok/.test(out(x)), out(x));
    t('the project source is NOT changed by a pass (propose-only)', readFileSync(join(pd, 'src/index.html'), 'utf8') === before);
    const mt = JSON.parse(readFileSync(join(pd, 'private/pass/typeset.json'), 'utf8')); t('a colour change shows in the pictures, so it needs a card', mt.visible === true && mt.samePictures === false && /#c00/.test(readFileSync(join(pd, 'private/pass/typeset.patch'), 'utf8')), JSON.stringify(mt));
    const rc = JSON.parse(readFileSync(join(pd, 'private/receipts', readdirSync(join(pd, 'private/receipts')).filter(f => /typeset/.test(f)).pop()), 'utf8')); t('the receipt says the script, not the agent, named the runner', rc.ranBy === 'gemini', JSON.stringify(rc.ranBy));
    { const fr = join(pd, 'fake-runner.mjs'); const keep = readFileSync(fr, 'utf8'); writeFileSync(fr, "import { readFileSync, writeFileSync } from 'node:fs'; const f = 'src/index.html'; writeFileSync(f, readFileSync(f, 'utf8').replace('<!-- note -->', '<style>a:hover{color:red}</style>')); \n"); const xa = ri('--cmd', 'animate', '--stage', 'pass'); const ma = JSON.parse(readFileSync(join(pd, 'private/pass/animate.json'), 'utf8')); t('a hover or motion change the still pictures cannot show still gets a card', xa.status === 0 && ma.samePictures === true && ma.visible === true, JSON.stringify(ma)); writeFileSync(fr, "import { readFileSync, writeFileSync } from 'node:fs'; const f = 'src/index.html'; writeFileSync(f, readFileSync(f, 'utf8').replace('Hello', 'Hello there')); \n"); ri('--cmd', 'distill', '--stage', 'pass'); const md = JSON.parse(readFileSync(join(pd, 'private/pass/distill.json'), 'utf8')); t('a words change in a page file needs a card', md.touchesContent === true && md.visible === true, JSON.stringify(md)); writeFileSync(fr, keep); }
    x = ri('--cmd', 'typeset', '--stage', 'pass'); t('re-running a command that already has a proposal needs --reason (nothing is overwritten first)', x.status !== 0 && /--reason/.test(out(x)), out(x));
    x = ri('--cmd', 'optimize', '--stage', 'pass'); const mo = JSON.parse(readFileSync(join(pd, 'private/pass/optimize.json'), 'utf8')); t('a change nobody can see (a comment) is marked "no card needed"', x.status === 0 && mo.visible === false && mo.samePictures === true, out(x));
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

rmSync(dir, { recursive: true, force: true });
console.log(fails ? `\n${fails} expectation(s) failed` : '\nall selftests passed'); process.exit(fails ? 1 : 0);
