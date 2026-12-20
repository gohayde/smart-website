---
name: cleanse-repo
description: Scan a project folder for junk (build artifacts, tool scratch output, stray backups, empty placeholder folders, ambiguous loose media) and unreferenced assets (images/videos/fonts not used anywhere in source, verified by grepping the codebase), then clean it up safely. Use when the user says "cleanse repo", "clean up this project", "organize this folder", "get rid of unwanted/unused files", "delete unused images/assets", or similar. Never deletes real project source without confirmation.
---

# Cleanse Repo

> **Where this fits:** part of the GoHayde `client-website-workflow`. Phase 7 (internal QA): clean the repo before the client preview and again before launch.

Clean up a messy project directory: remove junk, keep real work, never destroy something recoverable without asking. There is often no git safety net in these folders, so treat every ambiguous file as "ask, don't guess."

## Workflow

### 1. Scan

Walk the project root (and one or two levels into subprojects) and classify everything into four buckets:

**A. Regenerable build/dependency artifacts — safe to hard-delete directly**
`node_modules/`, `.next/`, `dist/`, `build/`, `.cache/`, `*.tsbuildinfo`, `.turbo/`, `__pycache__/`, `.venv/` (only if a lockfile/requirements.txt proves it's regenerable), `*.pyc`.

**B. Tool/editor scratch output — safe to hard-delete directly**
`.playwright-mcp/console-*.log`, `.playwright-mcp/page-*.yml` (timestamped debug artifacts), `*.bak` files, `.DS_Store`, `Thumbs.db`, editor swap files (`*.swp`, `*~`).

**C. Ambiguous large/loose files — move to review trash, never auto-delete**
Loose media at the project root that looks like scratch (ad-hoc screenshots, one-off exports) but could be reference material someone still wants: root-level `.png`/`.jpg`/`.jpeg` files not inside an `assets/`, `public/`, or `images/` folder, screenshot directories from browser-automation tools (e.g. `.playwright-mcp/*.jpeg`, `output/playwright/`), loose zip/archive files.

**D. Empty or placeholder folders — safe to remove directly**
Directories that are empty or contain only empty subdirectories.

**E. Unreferenced assets — verify by reference-checking, then move to review trash (or delete outright if the user asked for full/permanent cleanup)**
Any static asset — image, video, audio, font, icon, PDF — that sits in an asset directory (`public/`, `static/`, `assets/`, `images/`, `media/`, `src/assets/`, etc.) but is never referenced anywhere in source. This is the bucket to use when the user specifically asks to remove "unused" files, not just obvious junk.

Detection method — do this for every candidate file, don't guess from the filename:
1. Enumerate every asset file under the project's asset directories (`Glob`).
2. For each one, `Grep` the entire source tree (`src/`, `app/`, `components/`, config files, CSS, markdown/CMS content, `manifest.json`, `sitemap.xml`, etc.) for the filename itself (not the full path — code may reference it via a variable, alias, base path, or import). Also check for references without the extension (dynamic imports, `next/font`, icon sprite refs) and via string templates (e.g. `` `/images/reels/${i}.jpg` `` — a numbered/indexed file is "used" if the pattern matches, even though no single literal path appears).
3. A file only qualifies as unreferenced if the filename produces zero matches anywhere in source, config, and content files — not just component files. Check build/deploy config too (e.g. `manifest.json`, `next.config`, favicon declarations, OG/meta-image references) since assets can be referenced there without appearing in components.
4. Treat framework-default boilerplate assets that ship with a fresh scaffold (e.g. Next.js's default `public/*.svg`) as unreferenced candidates too if grep confirms nothing imports them — don't assume they're load-bearing just because they came with the template.
5. When in doubt whether a match is real usage vs. a coincidental substring hit, read the matching line before concluding the file is used.

Never treat a file as unused just because it "looks like" a placeholder (`img1.png`, `test.jpg`) — always verify by grep, since the naming heuristic alone is not reliable and duplicate-format assets (e.g. both a `.png` and `.svg` of the same logo) are common — only the referenced one should be flagged.

**Never touch (real project content):** source code directories, `package.json`/lockfiles, config files, docs/markdown reports, README, `.env` files (never delete or move — flag only), anything under active version control that `git status` shows as modified/untracked-but-intentional.

If a `.git` directory exists, run `git status` first. If it's a real repo, prefer relying on git for safety (uncommitted changes are a signal to leave a file alone) and mention any untracked files that look like in-progress work. If `.git` exists but `git status` fails (stub/corrupt), note there is no version-control safety net and be more conservative with bucket C.

### 2. Present the plan

Before touching anything, print a clear classification: what gets **deleted outright** (buckets A, B, D), what gets **moved to trash for review** (buckets C and E), and what's **kept untouched**. For bucket E specifically, list each candidate file with a one-line note on how you confirmed it's unreferenced (e.g. "grepped `nanoz-hero-background` across src/ and config — zero matches"). Include approximate sizes for the big items so the user knows what they're freeing up.

### 3. Confirm

Ask the user (via AskUserQuestion if there's a real decision, or just in text) to confirm before executing, especially for buckets C and E — reference-checking reduces false positives but doesn't eliminate them (e.g. an asset only referenced from a CMS/database rather than source). Offer two modes:
- **Safe (default):** buckets C and E move into `.cleanse-trash/<timestamp>/` at the project root instead of being deleted, so it's recoverable.
- **Permanent:** if the user explicitly says they don't need a backup / want it gone for good, delete C and E directly too.

Buckets A, B, D don't need per-item confirmation once the user has approved the overall plan — they're safe to remove directly.

### 4. Execute

- Delete buckets A, B, D directly.
- Move (not copy) buckets C and E into `.cleanse-trash/<timestamp>/`, preserving relative paths, unless permanent mode was chosen.
- If any bucket-E file was referenced from a place you can safely fix (e.g. an OG/meta-image pointing at a file you're removing), repoint that reference to a real, still-present asset rather than leaving a dangling path — don't just delete out from under a live reference.
- Do not run package manager commands (`npm install`, etc.) to "fix" anything removed — that's for the user to do when they next need the project to run.
- If the project has a build/typecheck command (`package.json` scripts, `Makefile`, etc.) and removed any bucket-E files, run it once after cleanup to catch a reference the grep pass missed. Report the result; don't silently ignore a failure.

### 5. Organize what's left (light touch)

Only if it's an obvious, low-risk win: consolidate genuinely loose reference files into a sensibly named folder (e.g. `reference/` or `assets/`) rather than leaving them scattered at root. Don't restructure real source code, rename project folders, or impose an opinionated layout — this step is tidying, not a refactor.

### 6. Report

Summarize: what was deleted, what was moved (and to where), what was kept, and approximate disk space freed. Call out bucket-E (unreferenced asset) removals separately since those are the ones most likely to surprise the user. If build artifacts were deleted (`node_modules`, `.next`, etc.), remind the user they'll need to reinstall/rebuild before next running that project. If you ran a build/typecheck as a post-cleanup check, report whether it passed.
