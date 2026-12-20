---
name: audit-run-logs
description: Scan past Claude Code session transcripts (and setup-website-project's own run-log.jsonl files, when present) to find recurring mistakes, corrections, and frustrations across multiple projects, then propose them as candidate Gotchas entries for the relevant skill. Use when the user asks to audit past sessions, find recurring issues, review error patterns, or wants to know what keeps going wrong across builds.
---

# Audit Run Logs

> **Where this fits:** part of `/smart-website`. Phase 10 close step: run only to confirm a pattern seen in this project recurs across projects (the 2+ rule below).

Find real, repeated problems from actual usage history — not hypothetical edge cases — and turn them into Gotchas entries in the skill(s) where they belong. This is the recurring half of the "workflow history as audit trail" pattern: `setup-website-project`'s `context.mjs --log-stage` writes the log entries as gates complete; this skill periodically reads them back (plus raw session transcripts, since not everything worth catching shows up as a logged `--issue`) and surfaces what's worth fixing.

## When to run this

- The user explicitly asks to audit past sessions / find recurring issues / review error patterns.
- Periodically (e.g. weekly, or after a batch of client builds) as a proactive quality check — suggest it if the user seems to be hitting the same kind of problem across two or more recent projects.

## Inputs

Two independent sources — use whichever exist, prefer both when available:

1. **Structured run logs** — `.setup-website-project/run-log.jsonl` files under each project root written by `setup-website-project`'s `context.mjs --log-stage`. These already have an explicit `issue` field for anything flagged during a gate, which is higher-signal than parsing free text.
2. **Raw session transcripts** — `~/.claude/projects/<project>/*.jsonl` (each line a JSON object; user turns are `type: "user"` with `message.content`). Use these when run logs are sparse/missing, or to catch problems the user mentioned but that never got logged as an explicit `--issue`.

## Workflow

1. Ask (via `AskUserQuestion`, not plain text) how many recent sessions/projects to scan if not specified — offer a sensible default (e.g. "last 50 sessions" or "since the last audit") alongside a custom option.
2. Collect the structured run-log entries first: find every `.setup-website-project/run-log.jsonl` under the user's known project folders, read all entries, and group by `issue` where present.
3. Collect raw transcript signal: scan the N most recent session `.jsonl` files, extract user-turn text, and look for corrections ("no don't", "that's wrong", "you missed"), repeated instructions (suggesting something isn't being enforced reliably), and recurring frustrations. This is judgment work — a script can extract the raw text, but pattern-finding across it needs the model.
4. **Only report patterns that recur 2+ times across different sessions/projects.** A single one-off complaint is a bug to fix in the moment, not a gotcha worth permanently documenting in a skill.
5. For each recurring pattern, identify which skill/stage it actually belongs to (`setup-website-project` and its specific stage, or a dependency skill like `media-gen`/`website-pass`/`feel-creation`/etc.) — a gotcha written into the wrong skill never gets read at the right moment.
6. Present the findings to the user before writing anything: pattern, which skill/stage, a short supporting quote or log excerpt, and how many times it recurred. Use `AskUserQuestion` to confirm which ones should actually be written in as Gotchas entries — don't auto-write.
7. For each confirmed pattern, write it into the relevant skill's `SKILL.md` following the existing Gotchas format already established in `media-gen`, `website-pass`, and `setup-website-project`: a short bolded title, then a description of what happened and what to check for — phrased **model-agnostically** (describe the failure and the check, never "Claude did X" or "the AI did Y", since these skills run under multiple different coding agents).

## Hard rules

- Never write a gotcha from a single occurrence — always require 2+ recurrences across different sessions or projects.
- Never phrase a gotcha as blame directed at a specific AI/model — phrase it as an observed failure mode and a check to run, so it reads correctly regardless of which agent loads the skill.
- Never silently rewrite or remove an existing Gotchas entry during this process — only append new ones, unless the user explicitly asks to revise or retire one that's stopped recurring.
- Always confirm findings with the user before writing them into any skill file.
- Keep each Gotchas entry short (2-4 sentences) — a concrete failure description plus a concrete check, not a long essay.
