# Renewal Radar contributor guide

## Conventions
- Keep the app local-first; do not add login, telemetry, or secret values.
- Use plain JavaScript and Node built-ins unless a dependency is necessary.
- Store user data in `data/items.json`; never commit real user data.
- Validate request data at the server boundary and escape user content in HTML.
- Keep date calculations timezone-stable and cover calendar edge cases.

## Commands
- `npm start` runs the app at http://localhost:3000.
- `npm run dev` starts the app with Node watch mode.
- `npm test` runs unit and HTTP integration tests.
- `npm run seed` replaces local data with demo data.
- `npm run digest` prints upcoming reminders from local data.

## How Codex should work
- Read this file and README before making changes.
- Keep changes focused, run `npm test`, and report failures accurately.
- Do not add real credentials or commit `data/items.json`.
- Update the README when commands, data behavior, or deployment steps change.
