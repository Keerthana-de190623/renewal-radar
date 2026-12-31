# Renewal Radar

Renewal Radar helps people notice document, warranty, bill, and subscription dates before they become surprises. It also makes recurring costs and subscriptions that may have gone unused easier to review.

## Features

- Add, edit, pause, and delete subscriptions, bills, documents, and warranties.
- Track amount, due or expiry date, cycle, reminder lead time, category, and notes.
- View due soon, overdue, annual recurring cost, and potential annual subscription savings.
- Check in as used or not used. Items with no use recorded for at least 30 days become cancel candidates; a use check-in resets the clock.
- Mark an item renewed to advance monthly and yearly dates, clamping month-end and leap-day dates safely.
- Import and export JSON and CSV.
- Run a local daily digest script. A GitHub Actions schedule runs tests and prints a digest when its scheduled event fires.
- Seed a disposable demo list with `npm run seed`.

## Understand

People keep renewal dates in scattered places and can miss expiries or pay for subscriptions they no longer use. The app makes dates and recurring commitments visible in one local dashboard.

## Plan

Folder structure:

```text
public/                 browser UI
src/                    HTTP server, storage, date, demo data and dashboard logic
scripts/                demo seeding and daily digest
api/                    Vercel serverless function entry point
test/                   unit, demo-mode and HTTP integration tests
.github/workflows/      CI and scheduled digest
data/                   local JSON data (ignored by Git)
vercel.json             Vercel demo deployment routes
```

## Build

Requirements: Node.js 20 or newer. There are no npm dependencies. Data is stored locally in `data/items.json` by default. The server binds to `127.0.0.1`; there is no account, analytics, or external service.

```sh
npm start
```

Open <http://localhost:3000>. For automatic restarts during development, use `npm run dev`. Set `PORT` or `DATA_FILE` in your environment to customize the local server and storage path. `.env.example` lists the supported settings; Node does not load `.env` automatically, so export variables in your shell or use your preferred local env loader.

To populate the demo dashboard, run `npm run seed`. This replaces the local list with fictional sample entries. Do not seed over data you want to keep. Back up with Export JSON before replacing local data. Imports replace the entire local list after validation.

## Test

```sh
npm test
```

Tests cover cycle advancement (including month-end and leap years), overdue and reminder windows, recurring cost and stale subscription logic, input validation, CSV quoting, path traversal, static asset encoding, Vercel demo mode, and core HTTP create/edit/check-in/renew/export/import/delete flows. Verified on 2026-12-31 with Node v24.19.0: 18/18 tests pass.

## Review

Review points addressed: calendar math uses UTC date-only values; user-entered text and item IDs are escaped/allowlisted; item fields are validated by the server; local data is ignored by Git (with `data/.gitkeep` keeping the folder); and amount/date edge cases have tests. A follow-up review fixed four mojibake sequences in `public/index.html`, added an ID allowlist in `validate()` plus HTML attribute escaping in `public/app.js`, and expanded the suite from 7 to 15 tests.

Known limitations: cycle advancement uses the current due date as its anchor, so a clamped leap-day or month-end date does not restore the original day on later cycles (for example, 2027-02-28 advances to 2028-02-28, not 2028-02-29). Data is plain JSON without encryption, so keep the computer account private and do not put confidential values in a shared repository. The current app has no notification delivery service: the digest prints to stdout for a local scheduler or CI log.

## Document

The settings, commands, local storage behavior, tests, and deployment limitations are described above. See [AGENTS.md](AGENTS.md) for repository conventions and instructions for future Codex changes.

## Ship

This is a local-first app. A safe live demo can run on a private machine using the demo dataset. For a public hosted demo, use a disposable instance and fictional data; the built-in JSON file store is not suitable for concurrent multi-user hosting. The server currently binds to loopback, so a hosted deployment needs an intentional hosting adapter and access controls.

### Vercel demo deployment (no credentials required)

`api/index.js` exports the request handler and `vercel.json` routes `/` and `/api/*` to it while `public/` assets are served statically. On Vercel (`VERCEL=1`, no `DATA_FILE`), `src/store.js` automatically starts in **demo mode**: seeded fictional items live in memory, and the UI shows a "Demo mode: fictional sample data. Changes are temporary and are not saved." banner. No database or secrets are needed.

```sh
npm i -g vercel   # if not already installed
vercel --prod
```

Live demo (public, seeded fictional data, no credentials): <https://renewal-radar-taupe.vercel.app> — verified 2026-12-31 with HTTP 200 for `/`, `/app.js`, `/style.css`, `/api/meta`, `/api/items`, and `/api/dashboard`. Changes are temporary because demo storage is in memory.

Local demo mode can also be forced with `DEMO_MODE=1 npm start`. For real persistent hosting, supply `DATA_FILE` on a writable persistent volume or replace `src/store.js` with a database adapter; serverless instances do not share memory.

Release checklist:

1. Run `npm test` and confirm it passes.
2. Run `npm run seed` and inspect the fictional demo dashboard.
3. Verify create, renew, import/export, and mobile layout in a browser.
4. Back up any wanted local JSON export; never commit `data/items.json`.
5. Configure a private host only after adding an appropriate persistent volume and access boundary.
6. Run `npm start` and confirm the app is reachable at the intended local address.

## Automate

`.github/workflows/checks.yml` runs tests on pushes and pull requests. At 08:15 UTC daily, and on manual workflow dispatch, it runs the digest script and writes upcoming reminders to the Actions log. GitHub-hosted runners cannot see your ignored local file; the scheduled run has no user data unless you intentionally provide a non-sensitive dataset. The workflow does not send email or notifications and needs no credentials. For local reminders, schedule `npm run digest` with Task Scheduler or cron on the computer that has the data file.

## Evidence log

| Date | Stage | Prompt | Model / reasoning effort | Codex work and outputs |
| --- | --- | --- | --- | --- |
| 2026-12-31 | Understand | Build Renewal Radar for renewal visibility and subscription waste | Model / effort not exposed in this session | Identified local-first, no-login goal and required dashboard, usage, renewal, import/export, and digest behaviors. |
| 2026-12-31 | Plan | Produce a short plan and folder structure first | Model / effort not exposed in this session | Chose plain Node HTTP and JSON storage; mapped `public/`, `src/`, `scripts/`, `test/`, and workflow folders. |
| 2026-12-31 | Build | Implement MVP | Model / effort not exposed in this session | Added local UI, API, JSON persistence, date and dashboard logic, demo seed, digest, and sample settings. |
| 2026-12-31 | Test | Run tests and fix failures | Model / effort not exposed in this session | Initial 7 unit and HTTP integration tests passed; JavaScript syntax checks passed; local HTTP smoke check returned 200 and listed five seeded items. |
| 2026-12-31 | Review | Self-review and list concrete improvements | Model / effort not exposed in this session | Added validation, HTML escaping, UTC date arithmetic, ignored local data, and explicit local-only deployment limits. |
| 2026-12-31 | Document | Document setup and behavior | Model / effort not exposed in this session | Wrote setup, test, storage, demo, deployment, and automation notes in this README. |
| 2026-12-31 | Ship | Prepare deployment steps and release checklist | Model / effort not exposed in this session | Added a runnable release checklist and private/demo hosting guidance. |
| 2026-12-31 | Automate | CI and scheduled reminder check without credentials | Model / effort not exposed in this session | Added push/PR test workflow and daily/manual stdout digest job; no credentials used. |
| 2026-12-31 | Review / Test | Verify existing files, run tests, investigate and fix failures | OpenCode / Big Pickle (effort: high; tokens not exposed) | Verified OS/shell and tool versions; ran `npm test` (7/7 initial), `npm run digest`; fixed 4 mojibake sequences in `public/index.html`, added an ID allowlist and attribute escaping, added `data/.gitkeep`, added 8 targeted tests. Two new tests failed on first run (leap-year anchor expectation, URL-normalized traversal probe); expectations were corrected after investigation. Final `npm test`: 15/15 pass. |
| 2026-12-31 | Document / Ship / Evidence | Prepare shareable repo and Codex Evidence Pack | OpenCode / Big Pickle (effort: high; tokens not exposed) | Updated README, initialized local Git repository with a clean commit (ignoring `data/*.json`), and generated `evidence/codex-evidence-pack.md` and `evidence/codex-evidence-pack.pdf` from the available Codex chat transcript, README evidence log, and verified command outputs. |
| 2026-12-31 | Ship / Test | Add credential-free Vercel demo deployment | OpenCode / Big Pickle (effort: high; tokens not exposed) | Added `api/index.js`, `vercel.json`, shared `src/demo-data.js`, in-memory demo mode in `src/store.js`, demo banner in UI, and 3 demo-mode tests; `npm test` verified 18/18 pass; public repo pushed to GitHub. |

## Evidence pack

`evidence/codex-evidence-pack.pdf` (11 pages, 184 KB, ready for form upload) and its source `evidence/codex-evidence-pack.md` collect the available Codex chat transcript verbatim, the 8 lifecycle stages, verified environment/tool versions, command outputs, test results, file inventory, capabilities, and explicit gaps where model, effort, token counts, or chat logs were not exposed. Token counts and reasoning effort are not fabricated. Rebuild the PDF with `python evidence/build-evidence-pdf.py` (uses Chrome/Edge headless or falls back to HTML).

## Publishing this project

```sh
git remote add origin <your-public-repo-url>
git push -u origin main
```

Use a disposable public host or a private machine for the live demo; do not publish `data/items.json` or any credentials.
