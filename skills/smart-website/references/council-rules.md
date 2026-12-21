# Council rules (Codex, Gemini)

1. Phase 0 runs `scripts/check-tools.mjs` and records which seats really work on this PC in `private/tools.json` and `Council seats:` in `WORKFLOW.md`. Never promise a hand-off to a seat that is missing.
2. All image, icon and 3D work goes out as ONE batch per need, with a written brief at `private/handoffs/<name>.md` containing the headings Branch, Worktree, Size limits, May touch, Deliverables. `node scripts/council-gate.mjs start --seat <seat> --brief <file>` refuses to start if the seat is missing or a heading is absent.
3. The report comes back at `private/handoffs/<name>-report.md` with Model used, Files (with sizes) and Screenshots. `council-gate.mjs report --report <file>` refuses without them.
4. Merge only after build, token lint and a visual check have ok receipts (`council-gate.mjs merge`).
5. Stop the Remote Control session after each report and note it in `WORKFLOW.md`.
6. Council is used at fixed points only (brand idea, hidden-error hunt, the image batch), never twice for the same check.
