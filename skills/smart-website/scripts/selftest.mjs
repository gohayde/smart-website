#!/usr/bin/env node
// Self test for the gates (run it after any change to scripts/: `node scripts/selftest.mjs`). Builds a throwaway project in a temp folder and
// tries to cheat every door. Every cheat must fail; the honest path must pass. Exit 1 if any expectation is wrong.
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, existsSync, rmSync } from 'node:fs';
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
r = run('gate.mjs', 'status'); t('home-first needs 4 receipts at build, not 58+', /6\. Build\s+receipts 0\/4/.test(out(r)), out(r));
w('SCOPE.md', 'Scope: full\n'); r = run('gate.mjs', 'status'); t('full scope needs one shape per page', /6\. Build\s+receipts 0\/61/.test(out(r)), out(r));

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

rmSync(dir, { recursive: true, force: true });
console.log(fails ? `\n${fails} expectation(s) failed` : '\nall selftests passed'); process.exit(fails ? 1 : 0);
