---
name: locallink
description: Start the current project's local dev server on a random free port and open it in the browser. Use when the user says "locallink", "give me a localhost link", "open this project locally", "run this and give me a link", or wants to quickly preview the current project in a browser with a random port.
---

# locallink

> **Where this fits:** part of `/smart-website`. Utility for any phase: quick local preview link.

Give the user a working `http://localhost:<random-port>` link for the **current project** (the project in the current working directory / open workspace) and open it in their default browser.

## Steps

1. **Identify the project's run command** by inspecting the current project root (not any other project):
   - `package.json` → check `scripts.dev`, then `scripts.start`. Detect framework (Vite, Next.js, CRA, Astro, etc.) to know the correct port flag.
   - `requirements.txt` / `manage.py` → Django (`python manage.py runserver`).
   - `app.py` / `main.py` with Flask/FastAPI → use `flask run` / `uvicorn`.
   - Static HTML with no build tool → serve the folder directly (e.g. `npx serve` or `python -m http.server`).
   - If a skill or config in the project already documents how to run it (e.g. an existing `run` skill, README, or CLAUDE.md), prefer that.

2. **Pick a random port** in the 3000–9999 range, then verify it's actually free before using it:
   - PowerShell: `Get-NetTCPConnection -LocalPort <port> -ErrorAction SilentlyContinue`
   - If occupied, pick another random port and recheck.

3. **Start the dev server on that port**, launched via `cmd /c` so it actually detaches and binds instead of dying silently — plain `Start-Process -FilePath npm` on Windows frequently exits without binding the port:
   - PowerShell: `Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "<command>" -WorkingDirectory "<project root>" -WindowStyle Hidden`
   - Vite: `npm run dev -- --port <port>`
   - Next.js: `npm run dev -- -p <port>`
   - Astro: `npm run dev -- --port <port>` (preview of the built site: `npm run preview -- --port <port>`)
   - CRA: set `PORT=<port>` env var then `npm start`
   - Static: `npx serve -l <port>` or `python -m http.server <port>`

4. **Confirm the port is bound** — don't poll with HTTP requests in a loop (slow, wastes tokens). Just check the socket directly, once, in a short retry loop against `Get-NetTCPConnection`, e.g.:
   ```powershell
   for ($i=0; $i -lt 10; $i++) { Start-Sleep -Seconds 1; if (Get-NetTCPConnection -LocalPort <port> -ErrorAction SilentlyContinue) { break } }
   ```
   A bound listening socket is enough evidence the server is up — no need to also curl it.

5. **Open the link in the default browser**:
   - PowerShell: `Start-Process "http://localhost:<port>"`

6. Report the final link back to the user as `http://localhost:<port>`.

## Notes

- Always target the **currently open project** — never a hardcoded or previously used project path.
- Always generate a **new random port** each time this skill runs, don't reuse a fixed default port.
- If the chosen random port fails to bind (race condition), retry with a new random port rather than falling back to a fixed one.
- If a dev server for this project is already running on some port, still honor the request by starting a fresh instance on a new random port unless the user says otherwise.
