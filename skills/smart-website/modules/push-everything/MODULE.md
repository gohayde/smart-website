---
name: push-everything
description: Stage all changes, commit, and push everything to the GitHub remote (origin) on the current branch. Use when the user says "push everything", "push it all", "commit and push", or wants to fully sync/deploy the repo to GitHub.
---

# Push Everything

> **Where this fits:** part of `/smart-website`. Utility for any phase: commit and push. Commit after every approved gate in `WORKFLOW.md`.

Stage, commit, and push all pending changes in this repo to GitHub in one go.

## Steps

1. Run `git status` to see what's changed (modified, added, deleted, untracked).
2. **Secret and privacy check before staging.** Confirm `private/` is in `.gitignore` and nothing under `private/`, `.env*`, `*.pem`, `*.key`, `credentials*`, contracts or raw client intake is staged or tracked (`git ls-files private`). Scan the diff for key-like strings (`sk-`, `AKIA`, `ghp_`, `-----BEGIN`). If found: unstage, warn Hadi, and stop. If old commits already contain private files, stop and ask before pushing. Never push secrets silently.
2b. **Preview checks.** In a /smart-website project with a running preview, run `node <skill-dir>/scripts/preview-check.mjs --urls <preview routes>` (cohesion: rhythm, raw hex, fluff budget; audit Floor checks: overflow, console errors, focus order, reduced motion). If it fails, fix first; do not push a failing preview unless Hadi says so.
3. Stage everything: `git add -A`
4. Run `git status` again to confirm exactly what's staged.
5. Write a concise commit message summarizing the changes (why, not just what), following the repo's recent commit style (`git log --oneline -5`).
6. Commit:
   ```
   git commit -m "$(cat <<'EOF'
   <message here>

   Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
   EOF
   )"
   ```
7. Push to the current branch's upstream: `git push origin HEAD`. If there's no upstream set yet, use `git push -u origin HEAD`.
8. Report the final `git status` and the pushed commit hash to the user.

## Notes

- If there's nothing to commit (clean tree) but there are unpushed local commits, skip straight to `git push`.
- If the push is rejected (remote has new commits), stop and tell the user — don't force-push without explicit confirmation.
- Never use `--force`, `--no-verify`, or skip hooks unless the user explicitly asks.
