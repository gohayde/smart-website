// Receipt registry. Why: in v0.4.0 an agent could fake any receipt with `--exec "echo ok"` and no outputs, and the gate only checked the id.
// Each receipt id now has an allowed skill, a required mode and, for scripts, a command that must contain the real script name.
// Used by run-skill.mjs (refuses a bad receipt when it is made) and gate.mjs (rejects it again when the gate reads it).
const slash = s => ({ skill: s, mode: 'handoff' });
// A script receipt must run `node <path>/<script>` with no shell tricks (`;`, `&`, `|`, `#`, backticks, redirects) so a comment or a second command cannot fake it.
const META = /[;&|#`<>$]/;
const script = (cmd, skill = 'smart-website') => ({ skill, mode: 'exec', exec: new RegExp('^\\s*node\\s+["\']?[^\\s;&|#`<>$"\']*' + cmd.replace(/\./g, '\\.') + '["\']?(\\s|$)'), noMeta: true });
export const REGISTRY = [
  [/^tool-check$/, script('check-tools.mjs')],
  [/^lane$/, script('set-lane.mjs')],
  [/^research-competitors$|^reference-breakdown$|^style-sheet-image$|^sitemap-builder$|^website-pass$|^approval$|^handoff$|^contact-test$|^export$|^score-\d+$/, { skill: 'smart-website', mode: 'handoff' }],
  [/^checker$/, { skill: /^(smart-website|hallmark|taste)$/ }],
  [/^critique-\d+$/, slash('impeccable')],
  [/^rhythm$/, script('check-cohesion.mjs')],
  [/^slots-validated$/, script('validate-slots.mjs')],
  [/^mock-images$|^assets$/, { skill: /^(smart-website|council)$/, mode: 'handoff' }],
  [/^impeccable-/, slash('impeccable')],
  [/^detect-\d+$/, slash('impeccable')],
  [/^build$/, { skill: 'smart-website', mode: 'exec', exec: /^\s*(npm run build|pnpm build|yarn build|npx astro build|astro build|node\s+[^\s;&|#`<>$]*build[^\s;&|#`<>$]*)(\s|$)/, noMeta: true }],
  [/^lint-tokens(-\d+|-final)?$/, script('lint-tokens.mjs')],
  [/^audit-page-\d+$/, script('audit-page.mjs')],
  [/^check-rhythm-\d+$/, script('check-rhythm.mjs')],
  [/^check-buttons-\d+$/, script('check-buttons.mjs')],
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
  if (r.mode === 'exec' && /^\s*echo\b/.test(r.execCommand || '')) return `receipt "${r.id}" ran a bare echo, which proves nothing`;
  return '';
}
