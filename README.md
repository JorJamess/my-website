# jameswebpupu

A private planner (calendar, to-dos, habits, goals, notes, a money summary and a photo library), behind a password login at `/app`. It runs on Cloudflare Workers.

<p>
  <img src="docs/img/jameswebpupu-today.webp" alt="The Today page of the planner" width="46%">
  <img src="docs/img/jameswebpupu-calendar.webp" alt="The month calendar" width="50%">
</p>

## What it does

- **Planner** at `/app`, behind a password login:
  - Today: the day as a timeline, what comes next, a quick note, recent notes.
  - Calendar: a month view with all-day and multi-day events, a done checkbox and a side panel per day.
  - Notes: search, pin, Markdown text.
  - Habits (daily, certain weekdays or every few days, with streaks and a 12-week history), Goals (milestones plus linked tasks, habits, events and notes) and To-dos with priority, status, categories and subtasks.
  - Insights: weekly and monthly counts with the previous period beside them, and simple charts. No made-up score.
  - Money: this month's income and spending, read from a separate expenses app over a read-only API.
  - Settings: weekly backups (download or restore any of them), log out of all devices, and install-as-app.
- **MCP server** at `/api/mcp`: an MCP client such as Claude can read the schedule, add or change events, and write notes.
- Light and dark themes, installable as a PWA, English UI.

## Stack

- Next.js 16 (App Router), TypeScript, Tailwind CSS 4, shadcn/ui, lucide-react
- Cloudflare Workers via [OpenNext](https://opennext.js.org/cloudflare), D1 (SQLite), KV for backups
- Zod for validation, a small hand-written JSON-RPC handler for MCP (Streamable HTTP, stateless)

## Checks

```bash
npm run check    # typecheck, lint, tests and a production build
```

The tests run against the real migrations on an in-memory SQLite, so they need no Cloudflare login. CI runs the same checks on every push.

## Layout

```
src/app/app/             the private planner pages (/app, /app/calendar, /app/notes, ...)
src/app/api/             REST API (login required) and /api/mcp
src/components/app/      planner UI
src/modules/             data access by domain (events, notes, tasks, summary)
src/lib/server/          auth, login lockout, messages, money client, MCP tools
tests/                   Vitest tests and the in-memory D1 stand-in
src/lib/                 shared helpers (time zone, backups)
migrations/              D1 schema
custom-worker.ts         Worker entry: serves the app and runs the weekly backup
```

## Run it locally

```bash
npm install
cp .dev.vars.example .dev.vars      # set ADMIN_PASSWORD, SESSION_SECRET and MCP_TOKEN
npm run db:migrate:local
npm run dev                          # http://localhost:3000
```

To try it on the real Workers runtime: `npm run preview`.

## Deploy

```bash
npx wrangler login
npx wrangler d1 create my-website-db           # put the database_id in wrangler.jsonc
npx wrangler kv namespace create my-website-backups   # put the id in wrangler.jsonc
npm run db:migrate:remote
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET
npx wrangler secret put MCP_TOKEN
npm run deploy
```

After that, every push to `main` can build and deploy through Cloudflare Workers Builds
(build: `npx opennextjs-cloudflare build`, deploy: `npx opennextjs-cloudflare deploy`).
Order for a change that adds a migration: back up (Settings), `npm run db:migrate:remote`, then push.

## Connecting an MCP client

Log in and open **Claude** in the menu: it shows the connector URL (it contains the secret token) and a ready-made command for Claude Code. The tools are `get_summary`, `list_events`, `search_events`, `create_event`, `update_event`, `delete_event`, `list_notes`, `get_note`, `create_note`, `update_note`, `delete_note`, `list_messages` and `mark_message_read`.

## Security notes

- The planner uses one password. After 5 wrong tries in 15 minutes an IP is locked out for 15 minutes.
- Sessions are signed cookies (HMAC); the MCP endpoint needs its own secret token.
- Secrets live in Cloudflare secrets and `.dev.vars` (never committed).

## Time zone

All dates are handled in Asia/Bangkok (UTC+07:00). Change `TZ_OFFSET` in `src/lib/time.ts` to use another fixed offset.

## Related

The money numbers come from a separate expenses app through `/api/integration/v1/*`, called over a Cloudflare service binding. Its repository is private.
