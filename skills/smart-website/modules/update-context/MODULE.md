---
name: update-context
description: Refresh a project's master context file so it reflects everything currently true about the project — not just append a dated note. Use when the user asks to "update context", "be on top of everything", "check all chats in the project", "refresh master context", or wants the context file fully current with no drift from actual project state.
---

# Update Context

> It refreshes CONTEXT.md from WORKFLOW.md and reports discrepancies; it never advances WORKFLOW.md.

> **Where this fits:** part of `/smart-website`. Any phase: run it when CONTEXT.md has drifted. It refreshes CONTEXT.md from WORKFLOW.md and reports discrepancies; it never advances WORKFLOW.md.

## Purpose

Use this skill to bring a project's context file fully up to date with the real current state of the project — code, files, git history, trackers, and recent decisions — while preserving useful older history.

This skill works for any project (client website builds, sales/outreach operations, internal tools, etc.). It is not tied to any specific project.

## What "up to date" means

When the user says "update context," "be on top of everything," or "context is maxed out," they mean: **make sure the context file is a fully accurate, current picture of the project** — not that new text should be physically placed at the top of the file.

- Being "up to date" is about accuracy and completeness, not document position.
- Do not treat "top" as a literal instruction to move text to the physical top of the file unless the user explicitly asks for that.
- The practical convention below (a dated "Updated Current Context" section near the top) exists only so a reader/agent sees the current state first — it is a formatting convenience, not the point of the request.
- If an existing "Updated Current Context" section is already accurate, say so and make only the corrections needed rather than rewriting it wholesale.

## Hard Rules

- Do not delete older context unless the user explicitly asks.
- Treat the actual project files (code, git log, configs) as source of truth before relying on memory, chat history, or a stale context file.
- If prior chat history is unavailable, say so and update from available files plus the current conversation.
- Do not invent completed work, sent messages, paid status, lead replies, or shipped features — verify against real files/git state first.
- Preserve exact approved wording when the user has corrected copy, messaging, or outreach text.
- Keep the updated section action-oriented: current goal, current state, next actions, rules/corrections, and relevant tools/skills.
- If the project is a sales/outreach operation, separate "warm leads", "fresh queue", "do not touch/low priority", and "next action now".
- If the project is a client build (e.g. website), separate "what's actually built/verified" from "what the old context file claimed" — flag any mismatch explicitly.

## Standard Workflow

1. Identify the project root.
   - Use the current working directory if it contains the project files.
   - If the user names a specific project or folder, use that instead.
   - Do not assume a specific project is the default; if ambiguous (e.g. multiple candidate project folders found), use `AskUserQuestion` listing the candidates rather than guessing or asking in plain text.

2. Find the master context file.
   - Look for `CONTEXT.md`, `context/master-context.md`, `README.md`, `notes/context.md`, or another obvious equivalent already in the project.
   - If none exists, use `AskUserQuestion` to confirm before creating a new file — offer the conventional `CONTEXT.md` as the recommended default plus an option to name a different file.
   - If the project type isn't obvious from files present (client build vs. sales/outreach vs. internal tool), ask which it is — this determines the section structure used in step 6.

3. Read source-of-truth files first — actual project state beats any written summary of it.
   - Inspect real code/build state: relevant source folders, `git status`, `git log`, package manifests, recent screenshots/test artifacts.
   - Read project notes, trackers, prompts, issue files, and any user-named files relevant to the project type (e.g. `tracker/*.xlsx`, `leads/*.md`, `Prompts/*.txt` for outreach projects; `docs/*`, `AGENTS.md` for build projects).
   - Compare what these files show against what the existing context file claims. Any mismatch is exactly what needs fixing.

4. Check local memory only when useful.
   - Search the assistant's memory index for project keywords.
   - Open only directly relevant entries if they contain current decisions or corrections.
   - Treat memory as secondary to project files and the current chat.

5. Inspect local chat/session history when available.
   - Use `scripts/collect_context_sources.py` to list likely recent session files and project files.
   - Prefer recent sessions whose cwd/path/title references the project.
   - Extract only durable facts: user corrections, final decisions, current statuses, exact wording, next actions, blockers, and file changes.
   - Do not paste whole chats into the context file.

6. Build the updated context section.
   - Use a dated heading: `## Updated Current Context - YYYY-MM-DD`.
   - Include:
     - Current goal in one or two paragraphs.
     - Current state, verified against real files/git — not just carried over from the old context file.
     - Active tasks/leads with known state and exact next action.
     - Fresh queue or backlog.
     - Rules/corrections that prevent repeated mistakes.
     - Tool/skill status if relevant.
     - What not to do right now.
     - Any place the old context file was wrong or stale, stated plainly.
   - Keep it concise enough to be read quickly, but complete enough that a fresh agent session can continue correctly without re-deriving state.

7. Insert without destroying history.
   - If the file already has a recent "Updated Current Context" section, replace that section with the corrected one (don't just stack another dated block on top if the prior one is still substantially the current state).
   - Otherwise, insert the new section after the H1 title.
   - Keep all older material below.

8. Verify.
   - Read back the first 100-200 lines.
   - Confirm the section reflects verified, current reality (not assumptions).
   - Confirm older context still exists below it.
   - Mention any chat history or file source that could not be read.

## Helper Script

Run this from the project root when you need a quick inventory:

```powershell
python <skill-dir>/scripts/collect_context_sources.py --project-root .
```

The script prints likely context files, prompt/note/tracker files, and recent local session files that mention the project path/name. Use the output as a navigation aid, not as a replacement for reading the files.

## Output Style

After updating, reply briefly with:
- The context file updated.
- The main corrections/additions made (especially any mismatch found between the old context file and actual project state).
- Whether chat history was fully available or partially inferred from local files/current chat.

Do not include a long recap unless the user asks.
