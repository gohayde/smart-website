#!/usr/bin/env node
// Bootstraps a GitHub repo for a new website project: git init, initial commit, gh repo create, push.
// Mechanical steps only — the project root/slug/visibility must already be decided before calling this.
//
// Usage: node bootstrap-github-repo.mjs --root <project-root> --slug <repo-slug> [--private|--public] [--message "commit message"]

import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : fallback;
}
function flag(name) {
  return process.argv.includes(`--${name}`);
}

const root = path.resolve(arg("root", process.cwd()));
const slug = arg("slug", path.basename(root).toLowerCase().replace(/[^a-z0-9-]+/g, "-"));
const visibility = flag("public") ? "--public" : "--private";
const commitMessage = arg("message", "Initial commit: project bootstrap");

function log(msg) {
  console.log(`[bootstrap-github-repo] ${msg}`);
}

function run(cmd, opts = {}) {
  return execSync(cmd, { cwd: root, stdio: opts.silent ? "pipe" : "inherit", encoding: "utf8" });
}

function isGitRepo() {
  try {
    execSync("git rev-parse --is-inside-work-tree", { cwd: root, stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

function hasRemote() {
  try {
    const out = execSync("git remote", { cwd: root, stdio: "pipe", encoding: "utf8" });
    return out.trim().length > 0;
  } catch {
    return false;
  }
}

if (!fs.existsSync(root)) {
  console.error(`[bootstrap-github-repo] Project root does not exist: ${root}`);
  process.exit(1);
}

// 1. Check gh auth before doing anything destructive/remote
try {
  execSync("gh auth status", { stdio: "pipe" });
} catch {
  console.error("[bootstrap-github-repo] gh CLI is not authenticated. Run `gh auth login` first. Aborting.");
  process.exit(1);
}

// 2. Init git if needed
if (!isGitRepo()) {
  log("initializing git repo...");
  run("git init -q");
} else {
  log("already a git repo.");
}

// 3. Warn (don't force) if there's already a remote
if (hasRemote()) {
  log("a git remote already exists — skipping repo creation. Existing remotes:");
  run("git remote -v");
  process.exit(0);
}

// 4. Check for unexpected/unrelated dirty state before committing
const status = run("git status --porcelain", { silent: true }).trim();
if (status === "") {
  console.error("[bootstrap-github-repo] No files to commit yet (working tree is clean/empty). Add project files first, then re-run.");
  process.exit(1);
}
log(`working tree has ${status.split("\n").length} changed/untracked file(s) to commit.`);

// 5. Stage and commit
run("git add -A");
try {
  run(`git commit -q -m "${commitMessage.replace(/"/g, '\\"')}"`);
  log("created initial commit.");
} catch (e) {
  console.error("[bootstrap-github-repo] git commit failed:", e.message);
  process.exit(1);
}

// 6. Create GitHub repo and push
log(`creating GitHub repo "${slug}" (${visibility.replace("--", "")}) and pushing...`);
try {
  run(`gh repo create "${slug}" ${visibility} --source=. --remote=origin --push`);
} catch (e) {
  console.error("[bootstrap-github-repo] gh repo create failed:", e.message);
  process.exit(1);
}

// 7. Report URL
try {
  const url = run("gh repo view --json url -q .url", { silent: true }).trim();
  console.log(`\n[bootstrap-github-repo] Done. Repo URL: ${url}`);
} catch {
  log("Repo created and pushed, but could not fetch URL via gh repo view — check the output above.");
}
