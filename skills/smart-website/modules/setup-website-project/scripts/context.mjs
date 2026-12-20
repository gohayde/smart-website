#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const RUN_LOG_REL_PATH = path.join(".setup-website-project", "run-log.jsonl");

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : undefined;
}

// ─── Stage logging mode ─────────────────────────────────────────────────────
// `node context.mjs --log-stage <stage> [--target <dir>] [--note "..."] [--issue "..."]`
// Appends one JSON-lines entry to <project-root>/.setup-website-project/run-log.jsonl
// every time a stage/gate completes. Best-effort and silent on failure — logging
// must never block the actual workflow. Read by scripts/audit-run-logs.mjs later
// to surface recurring issues across projects (Trick 13).
if (process.argv.includes("--log-stage")) {
  const stage = arg("log-stage");
  const target = arg("target") ? path.resolve(arg("target")) : process.cwd();
  const note = arg("note") || "";
  const issue = arg("issue") || "";
  try {
    const logDir = path.join(target, path.dirname(RUN_LOG_REL_PATH));
    fs.mkdirSync(logDir, { recursive: true });
    const logPath = path.join(target, RUN_LOG_REL_PATH);
    const entry = {
      timestamp: new Date().toISOString(),
      stage,
      note,
      issue: issue || undefined,
    };
    fs.appendFileSync(logPath, JSON.stringify(entry) + "\n", "utf8");
    console.log(`LOGGED: ${stage}${issue ? ` (issue: ${issue})` : ""}`);
  } catch {
    // Silent on failure — logging is best-effort, never block the workflow on it.
    console.log("LOG_WRITE_SKIPPED (best-effort, non-blocking)");
  }
  process.exit(0);
}

const start = process.argv.includes("--target")
  ? path.resolve(process.argv[process.argv.indexOf("--target") + 1] || process.cwd())
  : process.cwd();

const markers = ["AGENTS.md", "CONTEXT.md"];
const docs = [
  "docs/WEBSITE-BUILD-SPEC.md",
  "docs/DESIGN-DIRECTION.md",
  "docs/CONTENT-RULES.md",
  "docs/STACK-RULES.md",
  "docs/AGENT-WORKFLOW.md",
];

function exists(file) {
  try {
    return fs.existsSync(file);
  } catch {
    return false;
  }
}

function hasProjectMarkers(dir) {
  return markers.some((file) => exists(path.join(dir, file)));
}

function findUp(dir) {
  let current = path.resolve(dir);
  while (true) {
    if (hasProjectMarkers(current)) return current;
    const parent = path.dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

function findChildren(dir) {
  if (!exists(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => path.join(dir, entry.name))
    .filter(hasProjectMarkers)
    .map((projectDir) => {
      const stats = fs.statSync(projectDir);
      return { projectDir, mtimeMs: stats.mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);
}

function readPreview(file, maxChars = 5000) {
  if (!exists(file)) return null;
  const text = fs.readFileSync(file, "utf8");
  return text.length > maxChars ? `${text.slice(0, maxChars)}\n\n[truncated]` : text;
}

let projectRoot = findUp(start);
let candidates = [];

if (!projectRoot) {
  candidates = findChildren(start);
  if (candidates.length === 1) projectRoot = candidates[0].projectDir;
}

if (!projectRoot) {
  console.log("# Setup Website Project Context");
  console.log("");
  console.log(`NO_PROJECT_CONTEXT_FOUND for ${start}`);
  if (candidates.length > 1) {
    console.log("");
    console.log("Candidate project folders:");
    for (const candidate of candidates) console.log(`- ${candidate.projectDir}`);
    console.log("");
    console.log("Ask the user which project folder to use, then rerun with --target <folder>.");
  } else {
    console.log("Ask the user for the client website project folder.");
  }
  process.exit(0);
}

console.log("# Setup Website Project Context");
console.log("");
console.log(`PROJECT_ROOT: ${projectRoot}`);
console.log("");

for (const file of ["CONTEXT.md", "AGENTS.md", ...docs]) {
  const absolute = path.join(projectRoot, file);
  const content = readPreview(absolute);
  if (!content) continue;
  console.log(`## ${file}`);
  console.log("");
  console.log(content);
  console.log("");
}

// ─── Recent run-log summary ──────────────────────────────────────────────
// Best-effort, silent on failure. Shows the last few logged stage completions
// (and any flagged issues) so a resumed session sees recent history without
// re-deriving it from CONTEXT.md prose.
try {
  const logPath = path.join(projectRoot, RUN_LOG_REL_PATH);
  if (exists(logPath)) {
    const lines = fs.readFileSync(logPath, "utf8").trim().split("\n").filter(Boolean);
    const recent = lines.slice(-8).map((l) => {
      try {
        return JSON.parse(l);
      } catch {
        return null;
      }
    }).filter(Boolean);
    if (recent.length) {
      console.log("## Recent Run Log");
      console.log("");
      for (const entry of recent) {
        const issueSuffix = entry.issue ? ` — ISSUE: ${entry.issue}` : "";
        console.log(`- ${entry.timestamp} — ${entry.stage}${entry.note ? `: ${entry.note}` : ""}${issueSuffix}`);
      }
      console.log("");
    }
  }
} catch {
  // Silent on failure — never block context output over log-read issues.
}

console.log("## Context Loader Instructions");
console.log("");
console.log("- Treat AGENTS.md as the operating source of truth when present.");
console.log("- Treat CONTEXT.md as the latest handoff/current-state file when present.");
console.log("- Read full files directly before editing if any preview above is truncated.");
console.log("- If PROJECT_ROOT is a parent or wrong client, ask the user before continuing.");
