---
name: hunt-hidden-errors
description: Deep review that assumes the work has many hidden errors and keeps digging until it finds them, run by Claude and then by a different model family (Codex, or Gemini) through the council skill, with every finding verified against the real files or site before it is fixed. Use when the user says hunt hidden errors, find what you missed, deep review, assume there are bugs, make it 100x better, fresh eyes, or as part of site-qa and launch-site.
---

# Hunt Hidden Errors

A reviewer that thinks it is done stops at the easy issues. Telling it there are more makes it search harder, and it usually finds real ones. A second model family finds a different set.

## Rules
- Tell the reviewer a number: "This has at least 10 hidden errors a careful senior reviewer would catch. Find them." The number is a search target, not a fact. Never invent errors to reach it.
- Every finding must cite evidence: file and line, URL and screenshot, or a reproducible step. No evidence, no fix.
- Verify every finding yourself before fixing. Drop anything that does not reproduce and say so.

## Steps
1. **Scope:** name what is reviewed (whole site, a page, a skill, a plan) and the standard: `DESIGN.md`, `SITEMAP.json`, content JSON, `SCOPE.md`, the QA checklist in `site-qa`.
2. **Claude pass** with this prompt to yourself or a fresh subagent:
   ```text
   Review <scope> against <standards>. It contains at least 10 hidden errors
   that a careful senior designer, developer and copy editor would catch:
   broken or inconsistent behavior, off-token colors or fonts, spacing drift,
   copy errors or invented facts, accessibility gaps, mobile breakage, SEO gaps,
   form edge cases, slow assets. Look past the obvious. For each: what, where
   (file:line or URL + element), evidence, severity (requirement/suggestion), fix.
   ```
3. **Council pass:** "get a second opinion from Codex, read-only" (or Gemini) on the same scope and prompt, without showing it Claude's findings, so it is blind.
4. **Merge:** dedupe, verify each against the real files or the live page (Claude in Chrome for visuals), mark confirmed or rejected with a reason.
5. **Fix** confirmed requirements. Re-run the relevant checks.
6. **Report** in `qa/HIDDEN-ERRORS.md`: found by whom, confirmed or rejected, fixed or not. If either reviewer found fewer than 3 real issues, say so plainly; that is a good sign, not a failure.
