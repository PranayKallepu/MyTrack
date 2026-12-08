# MyTrack

A single-user web app for tracking work across projects:
**Project → Category → (Task | Phase → Section → Task)**, with progress calculated at every level.

React + TypeScript + Vite + Tailwind frontend, FastAPI backend, PostgreSQL database, organised as a modular monolith.
The planning documents in [`docs/`](docs/) are the source of truth; coding rules are in [AGENTS.md](AGENTS.md).

## Prerequisites

- [uv](https://docs.astral.sh/uv/) (installs Python 3.13 for the backend)
- Node.js 20 or later with npm
- PostgreSQL 16 or later: either a native install or Docker (`docker compose`)

## First-time setup

### 1. Database

**Native PostgreSQL** – as the `postgres` superuser, create a role and two databases (one for the app, one for tests):

```sql
CREATE ROLE mytrack LOGIN PASSWORD 'choose-a-password';
CREATE DATABASE mytrack OWNER mytrack;
CREATE DATABASE mytrack_test OWNER mytrack;
```

**Docker** – instead, run from the repository root:

```bash
POSTGRES_PASSWORD=choose-a-password docker compose up -d
```

This creates the `mytrack` database and, on first start, `mytrack_test` too.

### 2. Backend

```bash
cd backend
cp .env.example .env        # then fill in DATABASE_URL, TEST_DATABASE_URL and JWT_SECRET
uv sync                     # installs Python and the dependencies
uv run alembic upgrade head # creates the tables
uv run python -m app.scripts.create_user you@example.com   # asks for a password
```

To change the password later: `uv run python -m app.scripts.create_user you@example.com --reset`.

### 3. Frontend

```bash
cd frontend
npm install
```

## Running locally

In two terminals:

```bash
cd backend && uv run fastapi dev app/main.py      # API on http://localhost:8000 (docs at /docs)
cd frontend && npm run dev                        # app on http://localhost:5173
```

Open http://localhost:5173 and log in. The Vite dev server proxies `/api` to the backend, so no CORS setup is needed.

## Quality gate

Run all of these before calling a change done:

```bash
cd backend
uv run ruff check . && uv run ruff format --check .
uv run pytest                 # uses TEST_DATABASE_URL; drops and rebuilds that database's tables

cd ../frontend
npm run lint                  # ESLint, zero warnings allowed
npm run typecheck             # tsc --noEmit
npm test                      # Vitest
npm run format:check          # Prettier
```

## Database migrations

Schema changes go through Alembic only:

```bash
cd backend
uv run alembic revision --autogenerate -m "describe the change"
uv run alembic upgrade head
```

## Deployment (free tier)

Frontend on Vercel, backend on Render, PostgreSQL on Aiven (free plan, always on, no auto-pause). Free-tier limits change; check each provider.

1. **Aiven:** create a free PostgreSQL service and copy the connection details. Build the URL as `postgresql+psycopg://USER:PASSWORD@HOST:PORT/defaultdb?sslmode=require`. The port is not 5432, and SSL is required.
2. **Render:** New > Blueprint, pick this repo (`render.yaml`). Paste the Aiven URL as `DATABASE_URL` when asked. `JWT_SECRET` is generated; `COOKIE_SECURE` is `true`. Migrations run on every start.
3. **First user:** run once on your machine against Aiven: `cd backend; $env:DATABASE_URL="<aiven url>"; uv run python -m app.scripts.create_user you@example.com` (it prompts for a password).
4. **Vercel:** import the repo, root directory `frontend`, framework Vite. Edit the `destination` in `frontend/vercel.json` to your Render URL (`https://<service>.onrender.com`). The `/api` rewrite keeps the browser on one origin, so the session cookie works without CORS.
5. Open the Vercel URL and log in. The free Render service sleeps when idle, so the first request can take up to a minute.

Never commit real secrets; set them in the provider dashboards.

### Moving an existing database (for example from Neon to Aiven)

Use plain `postgresql://` URLs with `pg_dump` and `pg_restore` (they do not accept the `+psycopg` scheme):

```bash
pg_dump "<old url>" -F c --no-owner -f mytrack.dump
pg_restore -d "<aiven url>" --no-owner --clean --if-exists mytrack.dump
```

Then set the new `DATABASE_URL` in Render and redeploy. Aiven may power off a free service after long inactivity; regular use avoids this.

## Backups

```bash
pg_dump -h localhost -U mytrack -d mytrack -F c -f mytrack-$(date +%F).dump    # back up
pg_restore -h localhost -U mytrack -d mytrack --clean mytrack-2026-12-06.dump  # restore
```

## Project layout

```
backend/    FastAPI app (app/core, app/modules/<module>), Alembic migrations, pytest tests
frontend/   React SPA (src/app, src/api, src/components, src/features/<feature>)
docs/       The six planning documents
```
