#!/usr/bin/env python3
import argparse
import json
import os
from pathlib import Path


def safe_read_text(path: Path, limit: int = 400_000) -> str:
    try:
        data = path.read_bytes()[:limit]
        return data.decode("utf-8", errors="ignore")
    except Exception:
        return ""


def find_project_files(root: Path) -> list[Path]:
    patterns = [
        "context/*.md",
        "notes/*.md",
        "Prompts/*.txt",
        "prompts/*.txt",
        "leads/*.md",
        "tracker/*.xlsx",
        "tracker/*.csv",
        "*.md",
    ]
    found: list[Path] = []
    for pattern in patterns:
        found.extend(root.glob(pattern))
    return sorted(set(p for p in found if p.is_file()))


def iter_session_files(codex_home: Path) -> list[Path]:
    sessions = codex_home / "sessions"
    if not sessions.exists():
        return []
    files = [p for p in sessions.rglob("*.jsonl") if p.is_file()]
    files.sort(key=lambda p: p.stat().st_mtime, reverse=True)
    return files


def score_session(path: Path, needles: list[str]) -> int:
    text = safe_read_text(path)
    haystack = (str(path) + "\n" + text).lower()
    score = 0
    for needle in needles:
        if needle and needle.lower() in haystack:
            score += 1
    if "context/master-context.md" in haystack:
        score += 2
    if "outreach-tracker.xlsx" in haystack:
        score += 2
    return score


def main() -> int:
    parser = argparse.ArgumentParser(description="List likely context sources for an update-context run.")
    parser.add_argument("--project-root", default=".", help="Project root to inspect")
    parser.add_argument("--codex-home", default=str(Path.home() / ".codex"), help="Codex home folder")
    parser.add_argument("--max-sessions", type=int, default=12, help="Maximum matching sessions to print")
    args = parser.parse_args()

    root = Path(args.project_root).resolve()
    codex_home = Path(args.codex_home).resolve()
    project_name = root.name
    needles = [
        str(root),
        project_name,
        "Dubai Website Sales Machine" if "Dubai Website Sales Machine".lower() in str(root).lower() else "",
        "master-context.md",
    ]

    project_files = find_project_files(root)
    sessions = []
    for path in iter_session_files(codex_home):
        score = score_session(path, needles)
        if score > 0:
            sessions.append({
                "path": str(path),
                "score": score,
                "modified": path.stat().st_mtime,
            })
        if len(sessions) >= args.max_sessions:
            break

    output = {
        "project_root": str(root),
        "project_files": [str(p) for p in project_files],
        "matching_sessions": sessions,
    }
    print(json.dumps(output, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
