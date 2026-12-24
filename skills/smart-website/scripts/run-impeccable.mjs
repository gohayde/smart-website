#!/usr/bin/env node
// The one script that runs an Impeccable command through the seat the :setup decision names (Gemini, else the recorded fallback), and makes the receipt.
// Why: in the Rambrij build Gemini could not run unattended and Codex ran all nine commands without anyone knowing; "ran-by" was typed by hand. Here the
// script picks the runner from private/tools.json and private/fallback.json and writes ranBy itself, so the receipt says who REALLY ran it.
//
//   node run-impeccable.mjs --cmd typeset --stage pass                       propose-only: runs in a THROWAWAY CHECKOUT, nothing in the project changes
//   node run-impeccable.mjs --cmd document --stage style --writes DESIGN.md   any other stage: runs in the project, --writes names what it must produce
//   options: --id <receipt id>  --note "<extra instruction>"  --reads a,b  --timeout <seconds, default 1200>  --page /  --reason "<why, if redoing>"
//
// :pass (stage "pass") is propose-only. The project is copied to a temp folder, built, photographed (before), the seat runs the command there, the temp
// folder is built and photographed again (after), and the difference becomes private/pass/<cmd>.patch. The original project is never touched.
// private/pass/<cmd>.json records whether pictures, visible text (at 1440 or 390), attributes (href/alt/aria-*/title), or normalized CSS changed.
// Only when pictures, text, attributes and normalized CSS are all identical (and no content/motion change) is visible: false (no card needed, logged
// in one line via cards.mjs decision --auto). Anything else gets a card.
// If the runner is Claude itself the script cannot drive it: it prints the exact steps and exits 3 (then run the command with the Skill tool and make the receipt
// with run-skill.mjs --ran-by claude).
import { existsSync, readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, mkdtempSync, symlinkSync, rmdirSync, unlinkSync, statSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stageProblem } from './registry.mjs';
import { findGemini, findCodex, runnerSpec } from './probe-gemini.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 && process.argv[i + 1] !== undefined && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : d; };
const die = (m, code = 1) => { console.error('REFUSED: ' + m); process.exit(code); };
const jr = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
const cmd = arg('--cmd'), stage = arg('--stage'); if (!cmd || !stage) die('usage: run-impeccable.mjs --cmd <command> --stage <stage> [--writes a,b] [--id <id>] [--note "..."]', 2);
const id = arg('--id', `impeccable-${cmd}-${stage}`); const timeout = Number(arg('--timeout', 1200)) * 1000;
const roundId = id.match(/^(detect|critique)-(\d+)$/);
let sp = '';
if (roundId) {
  if (cmd !== roundId[1]) sp = `receipt id "${id}" requires --cmd ${roundId[1]}, not "${cmd}"`;
  else if (!['score', 'prepass'].includes(stage)) sp = `receipt id "${id}" may only run at stage "score" or "prepass", not "${stage}"`;
  else sp = stageProblem(`impeccable-${cmd}-prepass`);
} else {
  sp = stageProblem(id);
}
if (sp) die(sp);

// ---- who runs it: Gemini when the phase 0 test says ok, else the ONE recorded fallback decision
const tools = jr('private/tools.json'); if (!tools) die('no private/tools.json: run phase 0 (check-tools.mjs) first');
const g = tools.seats && tools.seats.gemini; const gs = g ? (g.status || (g.ok ? 'ok' : 'missing')) : 'missing';
let runner;
if (gs === 'ok') runner = 'gemini';
else { const fb = jr('private/fallback.json'); if (!fb) die(`Gemini is ${gs} and no fallback decision is recorded. Ask the :setup fallback card once and record it: node scripts/cards.mjs fallback --runner codex|claude`); runner = fb.runner; }
if (runner === 'claude') { console.log(`Runner for ${id} is claude (the recorded fallback). This script cannot drive Claude. Steps:\n1. node scripts/run-skill.mjs --begin impeccable ${cmd} --id ${id}\n2. run /impeccable ${cmd} with the Skill tool${stage === 'pass' ? ' as a PROPOSAL only: write private/pass/' + cmd + '.patch, ' + cmd + '-before.png, ' + cmd + '-after.png and ' + cmd + '.json ({"visible": true|false})' : ''}\n3. node scripts/run-skill.mjs impeccable ${cmd} --id ${id} --ran-by claude --writes <files>`); process.exit(3); }
const TEST = process.env.SW_SELFTEST === '1' && process.env.SW_RUNNER_CMD; // test hook, honoured only inside selftest.mjs
const bin = TEST ? null : runner === 'gemini' ? findGemini() : findCodex(); if (!TEST && !bin) die(`${runner} was recorded as the runner but its program was not found on this PC`);

// ---- the instruction the seat gets (written to a file, never put on a command line)
const passRules = stage === 'pass' ? `\nPROPOSE ONLY. You are working in a throwaway copy of the project. Change files in THIS folder only. Work on Home only; inner pages never get their own redesign. Do not touch private/. Do not add a claim, a fact, a number or a review that the client's brief (docs/CLIENT-BRIEF.md) does not support; you may reword, never add. Keep the existing tokens and DESIGN.md unless this command is about them.\n` : '';
const prompt = `You are running ONE Impeccable command for a local-business website.\nCommand: /impeccable ${cmd}   (stage: ${stage})\nFirst read AGENTS.md, PRODUCT.md, DESIGN.md, docs/CLIENT-BRIEF.md and brief.md if they exist. Run the command's own instructions fully, then stop.\n${passRules}${arg('--note') ? '\nExtra instruction: ' + arg('--note') + '\n' : ''}\nWhen done, reply with two plain lines: what you changed, and why. Never ask me a question.\n`;

const rcmd = (cwd, promptFile) => {
  if (TEST) { const [exe, ...a] = JSON.parse(process.env.SW_RUNNER_CMD); return spawnSync(exe, [...a, promptFile], { cwd, encoding: 'utf8', timeout }); }
  const spec = runnerSpec(runner, bin, promptFile, prompt); if (spec.error) die(spec.error);
  return spawnSync(spec.bin, spec.args, { cwd, input: spec.input, encoding: 'utf8', timeout, shell: spec.shell });
};
const runSkill = (...a) => spawnSync(process.execPath, [join(HERE, 'run-skill.mjs'), ...a], { encoding: 'utf8' });
const sha = f => createHash('sha256').update(readFileSync(f)).digest('hex');
const begin = runSkill('--begin', 'impeccable', cmd, '--id', id); if (begin.status !== 0) die((begin.stderr || begin.stdout || 'could not begin the receipt').trim());

function patchTouchesWords(patch) { // a changed line in a page or component file that is more than a comment, a blank or markup attributes counts as words
  let file = ''; for (const l of patch.split('\n')) { const f = l.match(/^\+\+\+ b\/(.+)$/); if (f) { file = f[1]; continue; } if (!/^[+-](?![+-])/.test(l) || !/\.(astro|html|md|mdx|tsx|jsx|vue|svelte|json)$/i.test(file) || /^content\//.test(file)) continue; const t = l.slice(1).replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').trim(); if (!t || /^(\/\/|\*|\/\*)/.test(t)) continue; if (/>[^<>{}]*[A-Za-z][^<>{}]*</.test(t) || /^[A-Za-z][^<>={}]*[A-Za-z]$/.test(t) || /(alt|title|aria-label|placeholder|content)="[^"]*[A-Za-z]/.test(t) || /"[^"]*[A-Za-z]{3,}[^"]*"\s*[,}]?$/.test(t) && /\.json$/i.test(file)) return true; }
  return false;
}

// Normalize hashed asset filenames (e.g. _astro/index.B7xK9q2A.css, assets/app-3f4a5b6c.js) without touching real links or words.
const normAssetPath = s => String(s)
  .replace(/((?:^|\/)(?:_astro|_next\/static|assets)\/[^/?#"' )]*?[._-])[A-Za-z0-9_-]{6,}(\.(?:css|js|mjs|cjs|woff2?|ttf|otf|png|jpe?g|webp|avif|svg|ico|map))(?=[?#"' )]|$)/gi, '$1HASH$2')
  .replace(/([./_-])(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{6,}(\.(?:css|js|mjs|cjs|woff2?|ttf|otf|png|jpe?g|webp|avif|svg|ico|map))(?=[?#"' )]|$)/gi, '$1HASH$2');
const normWs = s => String(s || '').replace(/\s+/g, ' ').trim();
const normCss = s => normAssetPath(String(s || '').replace(/\/\*[\s\S]*?\*\//g, ''))
  .replace(/\s+/g, ' ')
  .replace(/\s*([{};,])\s*/g, '$1')
  .replace(/;}/g, '}')
  .trim();

// Read built HTML and CSS files directly from the throwaway build folder and produce normalized snapshots for text, attributes and CSS.
function snapshotBuiltDir(root) {
  const htmlTexts = [], htmlAttrs = [], cssFiles = [], inlineStyles = [], scripts = [];
  if (!existsSync(root)) return { htmlText: '', htmlAttrs: '', css: '', js: '' };
  const walk = (d, rel) => {
    for (const f of readdirSync(d).sort()) {
      if (f === 'node_modules' || f === '.git') continue;
      const p = join(d, f), r = rel ? rel + '/' + f : f;
      if (statSync(p).isDirectory()) { walk(p, r); continue; }
      const ext = extname(f).toLowerCase();
      if (ext === '.js' || ext === '.mjs') { scripts.push(normAssetPath(r) + ':' + normWs(readFileSync(p, 'utf8'))); continue; }
      if (ext === '.css') {
        cssFiles.push(normAssetPath(r) + ':' + normCss(readFileSync(p, 'utf8')));
      } else if (ext === '.html' || ext === '.htm') {
        const raw = readFileSync(p, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
        let si = 0;
        for (const m of raw.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
          inlineStyles.push(`${r}#style${si++}:${normCss(m[1])}`);
        }
        { let sj = 0; for (const m of raw.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) scripts.push(`${r}#script${sj++}:${normWs(m[1]).replace(/(src\s*=\s*["']?)[^"'\s>]*[\\/]([^\\/"'\s>]*)/i, '$1$2').replace(/\.[0-9a-f]{6,}\./i, '.')}:${normWs(m[2])}`); }
        const noScriptStyle = raw.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ');
        const pageAttrs = [];
        let ti = 0;
        for (const tm of noScriptStyle.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)) {
          const tag = tm[1].toLowerCase(), attrStr = tm[2] || '';
          const sm = attrStr.match(/\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
          if (sm) inlineStyles.push(`${r}#inline${ti++}:${normCss(sm[1] ?? sm[2] ?? '')}`);
          const hits = [];
          for (const am of attrStr.matchAll(/\b(href|alt|title|aria-[a-z0-9-]+|action|method|formaction|formmethod|target|rel|type|name|required|disabled|role|for|autocomplete|pattern|minlength|maxlength|inputmode|value|checked|selected|placeholder|novalidate|formnovalidate|enctype|accept|multiple|readonly|min|max|step|on[a-z]+|data-[a-z0-9-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/gi)) {
            const k = am[1].toLowerCase();
            let v = normWs(am[2] ?? am[3] ?? am[4] ?? '');
            if (k === 'href' && tag === 'link') v = normAssetPath(v);
            hits.push([k, v]);
          }
          if (hits.length) { hits.sort((a, b) => a[0].localeCompare(b[0])); pageAttrs.push([tag, hits]); }
        }
        htmlAttrs.push([r, pageAttrs]);
        htmlTexts.push([r, normWs(noScriptStyle.replace(/<[^>]+>/g, ' '))]);
      }
    }
  };
  walk(root, '');
  return {
    htmlText: JSON.stringify(htmlTexts),
    htmlAttrs: JSON.stringify(htmlAttrs),
    js: JSON.stringify(scripts.sort()),
    css: JSON.stringify([...cssFiles.sort(), ...inlineStyles.sort()]),
  };
}

function finish(writes, extra = []) {
  const r = runSkill('impeccable', cmd, '--id', id, '--ran-by', runner, '--writes', writes.join(','), ...(arg('--reads') ? ['--reads', arg('--reads')] : []), ...(arg('--reason') ? ['--reason', arg('--reason')] : []), ...extra);
  process.stdout.write(r.stdout || ''); process.stderr.write(r.stderr || ''); process.exit(r.status || 0);
}

if (stage !== 'pass') {
  // ---- not a proposal: runs in the project and writes the files the caller named
  const wr = (arg('--writes') || '').split(',').map(s => s.trim()).filter(Boolean); if (!wr.length) die(`--writes <files this step must produce> is required for stage "${stage}" (a receipt with no outputs proves nothing)`);
  mkdirSync('private/prompts', { recursive: true }); const pf = resolve(`private/prompts/${id}.md`); writeFileSync(pf, prompt);
  const r = rcmd(process.cwd(), pf); if (r.status !== 0) die(`${runner} did not finish ${cmd} unattended (exit ${r.status}${r.error ? ', ' + r.error.code : ''}). ${((r.stderr || r.stdout || '').trim().split('\n').pop() || '').slice(0, 200)}`);
  finish(wr);
}

// ---- stage "pass": propose-only in a throwaway checkout
if (existsSync(`private/pass/${cmd}.json`) && !arg('--reason')) die(`${cmd} already has a proposal (private/pass/${cmd}.json). To make a new one pass --reason "<why>"; the old card answer then stops counting (it belongs to the old patch) and Hadi gets a new card.`);
const buildDir = (() => { try { const m = readFileSync('AGENTS.md', 'utf8').match(/^\s*(?:[-*]\s+)?(?:\*\*)?Build output(?:\*\*)?:\s*(?:\*\*)?\s*`?([\w./-]+)/im); if (m) return m[1]; } catch {} return existsSync('out') && !existsSync('dist') ? 'out' : 'dist'; })();
if (!existsSync('package.json')) die('no package.json: the pass needs a project that builds');
const SKIP = new Set(['node_modules', '.git', 'private', 'dist', 'out', '.astro', '.claude', '.impeccable', '.wrangler']); // .smart-website IS copied: the project's own prebuild guard lives there
const tmp = mkdtempSync(join(tmpdir(), `sw-pass-${cmd}-`));
const cleanup = () => { try { const nm = join(tmp, 'node_modules'); if (existsSync(nm)) { if (process.platform === 'win32') rmdirSync(nm); else unlinkSync(nm); } } catch {} try { rmSync(tmp, { recursive: true, force: true, maxRetries: 3 }); } catch {} };
cpSync(process.cwd(), tmp, { recursive: true, filter: s => !SKIP.has(s.slice(process.cwd().length).split(/[\\/]/).filter(Boolean)[0] || '') });
if (existsSync('node_modules')) { try { symlinkSync(resolve('node_modules'), join(tmp, 'node_modules'), 'junction'); } catch (e) { cleanup(); die(`cannot link node_modules into the throwaway copy (${e.code || e.message}); run npm install in the project and try again`); } }
const git = (...a) => spawnSync('git', ['-c', 'user.name=sw', '-c', 'user.email=sw@example.invalid', '-c', 'core.autocrlf=false', ...a], { cwd: tmp, encoding: 'utf8' });
git('init', '-q'); git('add', '-A'); git('commit', '-q', '-m', 'base');
const build = () => spawnSync('npm', ['run', 'build'], { cwd: tmp, encoding: 'utf8', shell: process.platform === 'win32', env: { ...process.env, CI: '1' } });

const req = createRequire(join(process.cwd(), 'noop.js')); let chromium; try { ({ chromium } = req('playwright')); } catch { try { ({ chromium } = await import('playwright')); } catch { cleanup(); die('Playwright is not installed: the before and after pictures cannot be made (npm i playwright)'); } }
const CH = process.env.SW_CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(f => { try { return statSync(f).isFile(); } catch { return false; } });
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon' };
async function shoot(tag) {
  const root = join(tmp, buildDir); if (!existsSync(root)) throw new Error(`the build made no ${buildDir}/ folder`);
  const srv = createServer((q, s) => { let p = decodeURIComponent((q.url || '/').split('?')[0]); let f = join(root, p); if (!f.startsWith(root)) { s.writeHead(403).end(); return; } try { if (statSync(f).isDirectory()) f = join(f, 'index.html'); } catch {} if (!existsSync(f)) { s.writeHead(404).end('not found'); return; } s.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }).end(readFileSync(f)); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  let b; try { b = await chromium.launch(); } catch (e) { if (!CH) throw e; b = await chromium.launch({ executablePath: CH }); }
  const out = [], doms = [];
  for (const [w, h, suf] of [[1440, 900, ''], [390, 800, '-390']]) {
    const pg = await b.newPage({ viewport: { width: w, height: h } }); await pg.goto(`http://127.0.0.1:${port}${arg('--page', '/')}`, { waitUntil: 'load' }); await pg.waitForTimeout(700);
    // Capture rendered body.innerText and href/alt/aria-*/title attributes inside this existing page (no extra browser launches).
    const dom = await pg.evaluate(() => {
      const ws = s => String(s || '').replace(/\s+/g, ' ').trim();
      const innerText = ws(document.body ? document.body.innerText : '');
      const attrs = [];
      for (const el of document.querySelectorAll('*')) {
        const tg = el.tagName.toLowerCase();
        const hit = [];
        for (const a of el.attributes) {
          const n = a.name.toLowerCase();
          if (n === 'href' || n === 'alt' || n === 'title' || (n === 'src' && tg === 'script') || n.startsWith('aria-') || /^(action|method|formaction|formmethod|target|rel|type|name|required|disabled|role|for|autocomplete|pattern|minlength|maxlength|inputmode|value|checked|selected|placeholder|novalidate|formnovalidate|enctype|accept|multiple|readonly|min|max|step)$/.test(n) || n.startsWith('on') || n.startsWith('data-')) hit.push([n, ws(a.value)]);
        }
        if (hit.length) { hit.sort((x, y) => x[0].localeCompare(y[0])); attrs.push([tg, hit]); }
      }
      return { innerText, attrs };
    });
    for (const [tg, hit] of dom.attrs) if (tg === 'link') for (const pair of hit) if (pair[0] === 'href') pair[1] = normAssetPath(pair[1]);
    doms.push(dom);
    await pg.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' }).catch(() => {}); await pg.waitForTimeout(150);
    const f = `private/pass/${cmd}-${tag}${suf}.png`; mkdirSync('private/pass', { recursive: true }); await pg.screenshot({ path: f, fullPage: true }); out.push(f); await pg.close();
  }
  await b.close(); srv.close(); return { pics: out, doms };
}
let beforePics, afterPics, buildOk = true, why = '';
try {
  let r = build(); if (r.status !== 0) { cleanup(); die(`the project does not build before the pass starts (${((r.stderr || r.stdout || '').trim().split('\n').pop() || '').slice(0, 160)}). Fix the build first`); }
  const beforeSnap = snapshotBuiltDir(join(tmp, buildDir));
  const beforeShot = await shoot('before');
  beforePics = beforeShot.pics;
  rmSync(join(tmp, buildDir), { recursive: true, force: true });
  mkdirSync('private/prompts', { recursive: true }); const pf = resolve(`private/prompts/${id}.md`); writeFileSync(pf, prompt);
  const run = rcmd(tmp, pf); if (run.status !== 0) { cleanup(); die(`${runner} did not finish ${cmd} unattended (exit ${run.status}${run.error ? ', ' + run.error.code : ''}). ${((run.stderr || run.stdout || '').trim().split('\n').pop() || '').slice(0, 200)}`); }
  rmSync(join(tmp, '.impeccable'), { recursive: true, force: true });
  git('add', '-A'); const d = git('diff', '--cached', '--binary'); const patch = d.stdout || '';
  const names = (git('diff', '--cached', '--name-only').stdout || '').split('\n').filter(Boolean);
  const bad = names.filter(n => /^(private|node_modules|\.git)\//.test(n)); if (bad.length) { cleanup(); die(`${runner} changed files it must not touch: ${bad.join(', ')}`); }
  writeFileSync(`private/pass/${cmd}.patch`, patch);
  r = build(); buildOk = r.status === 0; if (!buildOk) why = ((r.stderr || r.stdout || '').trim().split('\n').pop() || '').slice(0, 160);
  const afterSnap = buildOk ? snapshotBuiltDir(join(tmp, buildDir)) : null;
  const afterShot = buildOk ? await shoot('after') : null;
  afterPics = afterShot ? afterShot.pics : (() => { for (const [w, suf] of [[1440, ''], [390, '-390']]) writeFileSync(`private/pass/${cmd}-after${suf}.png`, readFileSync(beforePics[w === 1440 ? 0 : 1])); return [`private/pass/${cmd}-after.png`, `private/pass/${cmd}-after-390.png`]; })();
  const samePics = buildOk && beforePics.every((f, i) => sha(f) === sha(afterPics[i]));
  const textChanged = buildOk && (beforeShot.doms.some((d0, i) => d0.innerText !== afterShot.doms[i].innerText) || beforeSnap.htmlText !== afterSnap.htmlText);
  const attrsChanged = buildOk && (beforeShot.doms.some((d0, i) => JSON.stringify(d0.attrs) !== JSON.stringify(afterShot.doms[i].attrs)) || beforeSnap.htmlAttrs !== afterSnap.htmlAttrs || beforeSnap.js !== afterSnap.js);
  const cssChanged = buildOk && (beforeSnap.css !== afterSnap.css);
  const touchesContent = names.some(n => /^content\//.test(n)) || patchTouchesWords(patch) || textChanged;
  const nothing = names.length === 0;
  const motionOrState = ['animate', 'delight'].includes(cmd) && !nothing || /^[+-].*(@keyframes|transition|animation|:hover|:focus|:active|:checked|:target|prefers-reduced-motion|aria-)/m.test(patch); // the pictures are shot with motion switched off, so these never show there
  const visible = !buildOk || !samePics || textChanged || attrsChanged || cssChanged || touchesContent || motionOrState; // only when pictures, text, attributes and normalized CSS are all identical is it visible: false
  writeFileSync(`private/pass/${cmd}.json`, JSON.stringify({ command: cmd, runner, visible, noChange: nothing, samePictures: samePics, touchesContent, textChanged, attrsChanged, cssChanged, buildOk, buildError: why || undefined, files: names, patchBytes: Buffer.byteLength(patch), at: new Date().toISOString() }, null, 2) + '\n');
  console.log(`${cmd}: ${nothing ? 'no change proposed' : names.length + ' file(s) proposed'}; pictures ${samePics ? 'identical' : 'differ'}${textChanged ? '; visible text changed' : ''}${attrsChanged ? '; attributes changed' : ''}${cssChanged ? '; CSS changed' : ''}${touchesContent && !textChanged ? '; content words touched' : ''}${buildOk ? '' : '; THE PATCH DOES NOT BUILD (' + why + ')'}; ${visible ? 'needs a card' : 'no card needed (log it in one line: cards.mjs decision --cmd ' + cmd + ' --decision apply --auto)'}`);
} catch (e) { cleanup(); die(`the pass could not finish: ${e.message}`); }
cleanup();
finish([`private/pass/${cmd}.patch`, `private/pass/${cmd}-before.png`, `private/pass/${cmd}-after.png`, `private/pass/${cmd}-before-390.png`, `private/pass/${cmd}-after-390.png`, `private/pass/${cmd}.json`]);
