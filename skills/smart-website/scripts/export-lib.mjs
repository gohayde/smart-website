// Shared by export-site.mjs and gate.mjs: where the build output and export artifact live, a digest of exactly what is in them, and whether the source is committed.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
export const EXPORT_DIR = 'private/export';
export const buildDirName = (root = '.') => {
  const agPath = join(root, 'AGENTS.md');
  const ag = existsSync(agPath) ? readFileSync(agPath, 'utf8') : '';
  const stk = ((ag.match(/^\s*(?:[-*]\s+)?(?:\*\*)?Stack(?:\*\*)?:\s*(?:\*\*)?\s*`?([\w-]+)/im) || [])[1] || 'astro-static').toLowerCase();
  return ((ag.match(/^\s*(?:[-*]\s+)?(?:\*\*)?Build output(?:\*\*)?:\s*(?:\*\*)?\s*`?([\w./-]+)/im) || [])[1] || (stk === 'nextjs-static' ? 'out' : stk === 'plain-html' ? '.' : 'dist')).replace(/\/$/, '');
};
export const stackName = (root = '.') => {
  const agPath = join(root, 'AGENTS.md');
  const ag = existsSync(agPath) ? readFileSync(agPath, 'utf8') : '';
  return ((ag.match(/^\s*(?:[-*]\s+)?(?:\*\*)?Stack(?:\*\*)?:\s*(?:\*\*)?\s*`?([\w-]+)/im) || [])[1] || 'astro-static').toLowerCase();
};
export const buildCmdFromAgents = (root = '.') => {
  const agPath = join(root, 'AGENTS.md');
  const ag = existsSync(agPath) ? readFileSync(agPath, 'utf8') : '';
  const m = ag.match(/^\s*(?:[-*]\s+)?(?:\*\*)?Build command(?:\*\*)?:\s*(?:\*\*)?\s*`?([^`\r\n]+?)`?\s*$/im);
  return m ? m[1].trim() : null;
};
export const SKIP_TOP = new Set(['node_modules', '.git', 'private', '.astro', '.smart-website', '.claude', '.impeccable', '.wrangler']);
// SHA-256 over the sorted list of (relative path, file hash). A changed, added or removed file changes the digest.
export function digestDir(dir) {
  if (!existsSync(dir)) return null; const items = [];
  const walk = (d, rel) => { for (const f of readdirSync(d).sort()) { if (rel === '' && dir === '.' && SKIP_TOP.has(f)) continue; if (f === 'node_modules' || f === '.git') continue; const p = join(d, f), r = rel ? rel + '/' + f : f; if (statSync(p).isDirectory()) walk(p, r); else items.push(r + ':' + createHash('sha256').update(readFileSync(p)).digest('hex')); } };
  walk(dir, ''); return { digest: createHash('sha256').update(items.join('\n')).digest('hex'), files: items.length, routes: items.map(x => x.split(':')[0]).filter(x => /\.html$/.test(x)) };
}
// The hand-off files are written AFTER the export is cut, so a commit that touches only them (and the workflow log) does not change what is shipped.
const PAPER = /^(WORKFLOW\.md|HANDOFF\.md|docs\/HANDOFF-MESSAGE\.md|docs\/left-out\.json)$/;
export function sameShip(exportCommit, target) {
  if (!exportCommit || exportCommit === 'no-git' || !target) return true; if (exportCommit === target) return true;
  const r = spawnSync('git', ['diff', '--name-only', exportCommit + '..' + target], { encoding: 'utf8' }); if (r.status !== 0) return false;
  const names = r.stdout.split('\n').filter(Boolean); return names.every(n => PAPER.test(n));
}
export const gitHead = () => { const r = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; };
// Tracked or new source outside the build output, private/ and tool folders that is not committed.
export function dirtySource(buildDir) {
  const r = spawnSync('git', ['status', '--porcelain', '--untracked-files=all'], { encoding: 'utf8' }); if (r.status !== 0) return null;
  return r.stdout.split('\n').filter(Boolean).map(l => l.slice(3).replace(/^"|"$/g, '')).filter(f => !/^(private|node_modules|\.astro|\.smart-website|\.claude|\.impeccable|\.wrangler)\//.test(f) && !(buildDir !== '.' && (f === buildDir || f.startsWith(buildDir + '/'))));
}
