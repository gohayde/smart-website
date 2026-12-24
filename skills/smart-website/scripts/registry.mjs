import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
// Receipt registry. Why: in v0.4.0 an agent could fake any receipt with `--exec "echo ok"` and no outputs, and the gate only checked the id.
// Each receipt id now has an allowed skill, a required mode and, for scripts, a command that must contain the real script name.
// Used by run-skill.mjs (refuses a bad receipt when it is made) and gate.mjs (rejects it again when the gate reads it).
import { existsSync, readFileSync } from 'node:fs';
const slash = s => ({ skill: s, mode: 'handoff' });
const jr = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
// ---- Impeccable stages (references/impeccable-stages.md is the readable copy; this table is what is enforced) ----
// Every Impeccable command is assigned to stages, or is NOT USED. A receipt id must be impeccable-<command>-<stage>.
// shape takes "site" or any layout name as its stage. `home: true` means the command needs Home built (gate 6 done).
// `card: true` means NOT USED by default: it needs private/cards/<id>-use.json with a yes from Hadi's pick on a critique card.
export const IMPECCABLE = {
  init: { stages: ['style'] }, shape: { stages: ['site', '*'] }, document: { stages: ['style', 'finish'] },
  craft: { stages: ['home', 'pages'] }, design: { stages: ['home', 'pages'] }, extract: { stages: ['home', 'finish'] },
  critique: { stages: ['prepass'] }, detect: { stages: ['prepass'] }, audit: { stages: ['prepass'] },
  typeset: { stages: ['pass'], home: true }, layout: { stages: ['pass'], home: true }, colorize: { stages: ['pass'], home: true },
  animate: { stages: ['pass'], home: true }, delight: { stages: ['pass'], home: true }, distill: { stages: ['pass'], home: true },
  adapt: { stages: ['pass'], home: true }, optimize: { stages: ['pass'], home: true }, polish: { stages: ['pass', 'finish'], home: true },
  harden: { stages: ['finish'], home: true }, clarify: { stages: ['finish'], home: true },
  bolder: { stages: ['pass'], card: true, home: true }, quieter: { stages: ['pass'], card: true, home: true }, overdrive: { stages: ['pass'], card: true, home: true },
  onboard: { notUsed: true }, live: { notUsed: true }, ios: { notUsed: true }, android: { notUsed: true }, native: { notUsed: true }, visualize: { notUsed: true },
};
export const PASS_ORDER = ['typeset', 'layout', 'colorize', 'animate', 'delight', 'distill', 'adapt', 'optimize', 'polish'];
const phaseDone = (n, atIso) => {
  try {
    const cut = atIso ? Date.parse(atIso) : Infinity;
    const m = {};
    for (const l of readFileSync('private/phase-log.jsonl', 'utf8').split('\n').filter(Boolean)) {
      const e = JSON.parse(l);
      if (Number.isFinite(cut) && e.at) {
        const et = Date.parse(e.at);
        if (Number.isFinite(et) && et > cut) continue;
      }
      if (e.event === 'done') m[e.phase] = e;
      if (e.event === 'reopen') delete m[e.phase];
    }
    return !!m[n];
  } catch { return false; }
};
// Checks that can be made BEFORE the command runs (used by run-impeccable.mjs and again when the receipt is read).
export function stageProblem(id, atIso) {
  const m = id.match(/^impeccable-([a-z]+)-([a-z0-9-]+)$/);
  if (!m) return `receipt id "${id}" must be impeccable-<command>-<stage>, for example impeccable-typeset-pass (stages: see references/impeccable-stages.md)`;
  const [, cmd, stage] = m; const row = IMPECCABLE[cmd];
  if (!row) return `"${cmd}" is not an Impeccable command in references/impeccable-stages.md`;
  if (row.notUsed) return `/impeccable ${cmd} is NOT USED for local-business sites (references/impeccable-stages.md)`;
  if (!(row.stages.includes(stage) || (row.stages.includes('*') && stage !== 'pass'))) return `/impeccable ${cmd} may not run at stage "${stage}"; allowed: ${row.stages.join(', ')} (references/impeccable-stages.md)`;
  if (row.home && !phaseDone(6, atIso)) return `/impeccable ${cmd} needs Home built first (gate 6 is not done). Nothing in the pass runs before Home exists`;
  if (row.card) { const c = jr(`private/cards/${id}-use.json`); if (!c || !/^(yes|use|apply)/i.test(c.answer || '')) return `/impeccable ${cmd} is NOT USED by default. It needs a critique card that Hadi answered yes, saved as private/cards/${id}-use.json (node scripts/cards.mjs record)`; }
  return '';
}
function impeccableProblem(r) {
  const sp = stageProblem(r.id, r.started || r.ended) || (r.ended && r.ended !== r.started ? stageProblem(r.id, r.ended) : '');
  if (sp) return sp; const stage = r.id.match(/^impeccable-([a-z]+)-([a-z0-9-]+)$/)[2], cmd = r.id.match(/^impeccable-([a-z]+)-/)[1];
  if (stage === 'pass') { const need = ['.patch', '-before.png', '-after.png', `${cmd}.json`]; const w = (r.writes || []).map(x => x.path); for (const n of need) if (!w.some(p => p.endsWith(n))) return `receipt "${r.id}" is a propose-only pass: --writes must include the patch, both pictures and the private/pass/<name>.json record (<name>${n} missing); run-impeccable.mjs makes all four`; if (r.srcChanged) return `receipt "${r.id}": the pass changed source files (src, public or content) between begin and finish. A pass command only PROPOSES a patch; Hadi's card decides what is applied`; }
  return ranByProblem(r);
}
// Who ran it. Rule: Gemini runs every Impeccable command. If Gemini is not ok, the :setup card records ONE fallback decision (codex, else claude).
function ranByProblem(r) {
  if (!r.ranBy) return `receipt "${r.id}" needs --ran-by gemini|codex|claude (who really ran the command)`;
  const tools = jr('private/tools.json'); if (!tools) return `receipt "${r.id}": no private/tools.json, so the Gemini test never ran (phase 0)`;
  const g = tools.seats && tools.seats.gemini; const gs = g ? (g.status || (g.ok ? 'ok' : 'missing')) : 'missing';
  if (r.ranBy === 'gemini') return gs === 'ok' ? '' : `receipt "${r.id}" says gemini ran it, but the phase 0 test says gemini is ${gs}`;
  const fb = jr('private/fallback.json');
  if (!fb) return `receipt "${r.id}" was run by ${r.ranBy}, but the table assigns Gemini and no fallback decision is recorded. Gemini is ${gs}: ask the :setup fallback card once (node scripts/cards.mjs fallback)`;
  if (fb.runner !== r.ranBy) return `receipt "${r.id}" was run by ${r.ranBy}, but the recorded fallback decision says ${fb.runner}`;
  return '';
}

// A script receipt must run `node <path>/<script>` with no shell tricks (`;`, `&`, `|`, `#`, backticks, redirects) so a comment or a second command cannot fake it.
const META = /[;&|#`<>$]/;
const script = (cmd, skill = 'smart-website') => ({ skill, mode: 'exec', exec: new RegExp('^\\s*node\\s+["\']?[^\\s;&|#`<>$"\']*' + cmd.replace(/\./g, '\\.') + '["\']?(\\s|$)'), noMeta: true });
export const REGISTRY = [
  [/^tool-check$/, script('check-tools.mjs')],
  [/^lane$/, script('set-lane.mjs')],
  [/^research-competitors$|^reference-breakdown$|^style-sheet-image$|^sitemap-builder$|^website-pass$|^approval$|^handoff$|^contact-test$|^score-\d+$/, { skill: 'smart-website', mode: 'handoff' }],
  [/^checker$/, { skill: /^(smart-website|hallmark|taste)$/ }],
  [/^critique-\d+$/, { skill: 'impeccable', mode: 'handoff', extra: ranByProblem }],
  [/^rhythm$/, script('check-cohesion.mjs')],
  [/^look-distinct$/, { skill: 'smart-website', mode: 'exec', exec: /^\s*node\s+(?:"[^"]+"|'[^']+'|[^\s;&|#`<>$"']+)\s*$/, noMeta: false, extra: r => {
    const c = (r.execCommand || '').trim();
    const m = c.match(/^node\s+(?:"([^"]+)"|'([^']+)'|(\S+))\s*$/);
    if (!m) return `receipt "${r.id}": run exactly \`node <installed path>/check-distinct.mjs\` with no arguments (the look check reads the project's own DESIGN.md, LOOK.json and the shipped registry)`;
    const given = resolve(m[1] || m[2] || m[3]);
    if (!/(^|[\\/])check-distinct\.mjs$/.test(given)) return `receipt "${r.id}": the command must run check-distinct.mjs`;
    // Any copy byte-identical to the shipped checker is fine (skill folder or .smart-website/); an edited copy is not.
    let a = '', b = ''; try { a = readFileSync(given, 'utf8'); b = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'check-distinct.mjs'), 'utf8'); } catch {}
    return a && a === b ? '' : `receipt "${r.id}": that check-distinct.mjs is not the shipped checker (run the one in the skill folder or .smart-website/)`;
  } }],
  [/^slots-validated$/, script('validate-slots.mjs')],
  [/^mock-images$|^assets$/, { skill: /^(smart-website|council)$/, mode: 'handoff' }],
  [/^impeccable-/, { skill: 'impeccable', mode: 'handoff', extra: impeccableProblem }],
  [/^detect-\d+$/, { skill: 'impeccable', mode: 'handoff', extra: ranByProblem }],
  [/^brief-form$|^brief-check-(mock|prepass|clarify|handoff)$/, script('check-brief.mjs')],
  [/^brief-coverage$/, { ...script('check-brief.mjs'), extra: r => /--coverage\b/.test(r.execCommand || '') ? '' : `receipt "${r.id}" must run check-brief.mjs --coverage` }],
  [/^content-check(-final)?$/, script('check-content.mjs')],
  [/^check-links-(\d+|final)$/, script('check-links.mjs')],
  [/^pass-decisions$/, { ...script('cards.mjs'), extra: r => /\bcheck-pass\b/.test(r.execCommand || '') ? '' : `receipt "${r.id}" must run cards.mjs check-pass` }],
  [/^build$/, { skill: 'smart-website', mode: 'exec', exec: /^\s*(npm run build|pnpm build|yarn build|npx astro build|astro build|node\s+[^\s;&|#`<>$]*build[^\s;&|#`<>$]*)(\s|$)/, noMeta: true }],
  [/^export$/, script('export-site.mjs')],
  [/^lint-tokens(-\d+|-final)?$/, script('lint-tokens.mjs')],
  [/^audit-page-\d+$/, script('audit-page.mjs')],
  [/^check-rhythm-\d+$/, script('check-rhythm.mjs')],
  [/^check-buttons-\d+$/, { ...script('check-buttons.mjs'), extra: r => /--no-sticky|--no-cta/.test(r.execCommand || '') ? `receipt "${r.id}": the always-on CTA check cannot be switched off` : '' }],
  [/^lighthouse$/, { skill: 'smart-website', mode: 'exec', exec: /^\s*(npx\s+(--no-install\s+)?)?lighthouse\b/i, noMeta: true }],
];
const ok = (spec, v) => spec instanceof RegExp ? spec.test(v || '') : typeof spec === 'string' ? spec === v : true;
// Returns '' when the receipt fits the registry, else the reason.
export function registryProblem(r) {
  const row = REGISTRY.find(([re]) => re.test(r.id));
  if (!row) return ''; // ids not in the registry are free-form (extra receipts)
  const s = row[1];
  if (!ok(s.skill, r.skill)) return `receipt "${r.id}" must come from skill ${s.skill}, not "${r.skill}"`;
  if (s.mode && r.mode !== s.mode) return `receipt "${r.id}" must be made in ${s.mode} mode (${s.mode === 'exec' ? 'run the real script with --exec' : 'use --begin, run the sub-skill, then finish'}), not ${r.mode}`;
  if (s.exec && !(s.exec instanceof RegExp ? s.exec.test(r.execCommand || '') : (r.execCommand || '').includes(s.exec))) return `receipt "${r.id}" must run ${s.exec} (it ran "${r.execCommand || 'nothing'}")`;
  if (s.noMeta && META.test((r.execCommand || '').replace(/--[\w-]+\s+"[^"]*"/g, ''))) return `receipt "${r.id}": the command contains shell metacharacters (; & | # ` + '`' + ` < > $); run the real script on its own`;
  if (s.extra) { const p = s.extra(r); if (p) return p; }
  if (r.mode === 'exec' && /^\s*echo\b/.test(r.execCommand || '')) return `receipt "${r.id}" ran a bare echo, which proves nothing`;
  return '';
}
