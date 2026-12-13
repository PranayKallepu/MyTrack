# MyTrack 5 – Architecture and Technology Blueprint

Dec 6, 2026 · @Pranay

## Summary

MyTrack is one React single-page app talking to one FastAPI service backed by one PostgreSQL database. Inside the FastAPI service, code is split into feature modules (auth, projects, categories, hierarchy, tasks, progress, dashboard) with strict layers, which is what "modular monolith" means.

**What is a modular monolith?** One deployable application (a monolith) whose code is organised as independent modules with clear boundaries. Compare it with an Express app where every feature has its own `routes/`, `controllers/` and `services/` folder and features talk only through exported functions, never by reaching into each other's database queries.

**Why not microservices?** For a single-user app they add network calls, multiple deployments and distributed debugging with no benefit. A well-split monolith can still be broken into services later if a module ever needs it, because its boundaries already exist.

**Rules that keep it modular**

1. Each module owns its tables. Only the `tasks` module writes to `tasks`.
2. Modules call each other through their service functions, never through another module's repository or models.
3. Requests flow one way: router, then service, then repository, then database. A repository never calls a service.
4. The `progress` module only reads; it never changes data.

## At a glance

> **Diagram:** MyTrack architecture · 3 parts, 3 backend layers. The interactive diagram is only in the [online version of this document](https://claude.ai/artifact/QqXNnLTB3YbYtGgSXKBrJ4).

A request always enters through a router, passes through a service, and reaches the database only through a repository.

## Technology choices

The agreed stack (React, TypeScript, Vite, Tailwind, FastAPI, PostgreSQL) stays as is. The table adds only the small libraries each part needs; every one is widely used and replaceable. Versions are pinned when the project is set up, using the current stable release of each.

### Backend

| Need | Choice | Why | Node.js equivalent |
| --- | --- | --- | --- |
| Web framework | FastAPI | Agreed; typed routes and automatic `/docs` | Express |
| Validation | Pydantic (comes with FastAPI) | Request and response models double as validation | Zod |
| Database access | SQLAlchemy 2.0 (sync style) | The standard Python ORM; sync code is easier to learn and fast enough for one user | Prisma / Knex |
| Migrations | Alembic | Versioned schema changes, made by the SQLAlchemy authors | Prisma Migrate |
| PostgreSQL driver | psycopg 3 | Current official driver | `pg` |
| Settings | pydantic-settings | Reads `.env` into a typed settings object | `dotenv` |
| Password hashing | Argon2 via `pwdlib` | Modern, recommended hash | `bcrypt` |
| Session token | PyJWT in an HttpOnly cookie | Small and well known | `jsonwebtoken` |
| Tests | pytest + FastAPI `TestClient` | Standard; runs the real app against a test database | Jest + Supertest |
| Lint and format | Ruff | One fast tool for both | ESLint + Prettier |
| Packaging | uv | Fast installs, one lock file | npm |

### Frontend

| Need | Choice | Why |
| --- | --- | --- |
| Routing | React Router | URL per screen, including the Task panel query parameter |
| Server data | TanStack Query | Caching, loading and error states, and refetch after a change, without writing it by hand |
| Drag and drop | dnd-kit | Accessible sortable lists for reordering |
| Markdown notes | react-markdown | Safe rendering of notes; no raw HTML |
| Icons | lucide-react | SVG icons that follow the text colour and theme, replacing emoji and glyph characters; only the icons used are bundled |
| Forms | Plain controlled inputs | Forms are tiny; a form library is not needed yet |
| Tests | Vitest + React Testing Library | Same config as Vite |
| Lint and format | ESLint + Prettier | Standard for TypeScript |

### Local infrastructure

| Need | Choice |
| --- | --- |
| Database | PostgreSQL in Docker Compose |
| Run everything | `docker compose up` for the database; `uv run fastapi dev` and `npm run dev` for the apps |
| Alternative | A natively installed PostgreSQL (16 or later) works the same way; only `DATABASE_URL` changes. Approved Dec 6, 2026 because Docker is not installed on the development laptop. |

**Supporting tools added during setup** (part of the approved tools above, no new runtime libraries): jsdom, @testing-library/dom, @testing-library/jest-dom and @testing-library/user-event for Vitest + React Testing Library; typescript-eslint, eslint-plugin-react-hooks, eslint-plugin-react-refresh and eslint-config-prettier for ESLint + Prettier; @tailwindcss/vite for Tailwind. TypeScript is pinned to 6.0 because typescript-eslint does not yet support TypeScript 7.

**Not added on purpose:** Redux (TanStack Query already holds server data), GraphQL, Celery or queues, Redis, Kubernetes. None is needed for one user.

## Folder structure

One repository with two apps side by side (a "monorepo"), so a feature's backend and frontend change in the same pull request.

```
mytrack/
├── backend/
│   ├── pyproject.toml
│   ├── alembic/                  # migrations
│   ├── app/
│   │   ├── main.py               # creates FastAPI app, mounts routers
│   │   ├── core/                 # config, db session, security, errors
│   │   └── modules/
│   │       ├── auth/
│   │       ├── projects/
│   │       ├── categories/
│   │       ├── hierarchy/        # phases + sections
│   │       ├── tasks/
│   │       ├── progress/         # read-only calculations
│   │       └── dashboard/
│   └── tests/                    # mirrors modules/
├── frontend/
│   ├── package.json
│   └── src/
│       ├── app/                  # router, layout, providers
│       ├── api/                  # typed fetch client + types
│       ├── components/           # shared UI: ProgressBar, Modal, Dropdown
│       └── features/
│           ├── auth/
│           ├── dashboard/
│           ├── projects/
│           ├── workspace/        # categories, phases, sections view
│           └── tasks/            # task rows + Task panel
├── docs/                         # these six documents as Markdown
├── docker-compose.yml
└── README.md
```

**As built, in addition to the tree above:** `backend/app/scripts/create_user.py` (first user), `backend/app/core/ordering.py` and `schemas.py` (shared reorder check and input types), `auth/dependencies.py` (`get_current_user`), and tests split into `backend/tests/modules/` (API tests) and `backend/tests/unit/`. The frontend adds `src/test/` (Vitest setup and helpers). CI is in `.github/workflows/ci.yml`.

**Inside one backend module** (example: `tasks/`)

| File | Job | Express equivalent |
| --- | --- | --- |
| `router.py` | HTTP routes; turns requests into service calls | `routes/tasks.js` |
| `schemas.py` | Pydantic request and response models | Zod schemas / DTOs |
| `service.py` | Business rules, e.g. "section must be in the same category" | `services/taskService.js` |
| `repository.py` | SQL queries through SQLAlchemy | Data-access layer |
| `models.py` | SQLAlchemy table classes | Prisma model |

Why split service and repository? The service can be unit-tested with a fake repository, and SQL stays in one place per module.

## Progress calculation rules

> Terminology: this section and documents 3 and 4 use the code names. In the UI, code `phase` is shown as **Section** and code `section` is shown as **Phase** (see the glossary in document 1).

Progress at every level is done tasks divided by all tasks under that level, calculated on the server by the `progress` module. The frontend never calculates it, so the numbers are always the same everywhere.

1. **Task:** 0% unless status is Done, then 100%. In progress and Blocked count as 0% (decision D10).
2. **Section:** done tasks in the section / all tasks in the section.
3. **Phase:** done tasks in all its sections / all tasks in all its sections.
4. **Category:** done / all for every task with that `category_id`, direct and inside sections.
5. **Project:** done / all across every category of that project. Standalone categories (v1.2, `project_id` null) have category progress only and count toward no project.
6. **Empty group:** returns `{ done: 0, total: 0, percent: 0 }` and the UI shows an empty bar with "0 / 0", not a red 0%.
7. **Rounding:** `percent = floor(done * 100 / total)`, so 100% appears only when everything is finished.
8. **Archived projects** keep their progress; nothing is recalculated differently.

**Worked example** (Learning category from document 2): 2 direct tasks (1 done), Phase 1 with 10 tasks (8 done), Phase 2 with 10 tasks (2 done). Category = (1 + 8 + 2) / (2 + 10 + 10) = 11 / 22 = 50%.

This is task-weighted: each task counts once, wherever it sits. If Phase 2 had 30 tasks instead of 10, the category would drop below 50%, which reflects the real remaining work better than averaging the phase percentages.

**How it is coded:** a pure function `calculate(done: int, total: int) -> Progress` plus one SQL query per project (document 3). The pure function is the most heavily unit-tested piece of the app: empty, all done, none done, rounding edge cases.

## Cross-cutting concerns

| Concern | Approach |
| --- | --- |
| Authentication | One user row; `POST /auth/login` checks the Argon2 hash and sets a signed JWT in an HttpOnly, SameSite=Lax cookie. A FastAPI dependency `get_current_user` protects every router except `/auth/login` and `/health`. |
| First user | Created by a command-line script (`uv run python -m app.scripts.create_user`), not a public sign-up page. |
| Configuration | All secrets and URLs in environment variables (`DATABASE_URL`, `JWT_SECRET`), loaded by pydantic-settings. `.env` is in `.gitignore`; `.env.example` with placeholder values is committed. |
| Errors | Services raise typed exceptions (`NotFound`, `Conflict`, `InvalidMove`); one global handler turns them into the error shape in document 4. Unknown errors log the stack trace and return a generic 500. |
| Transactions | One database session per request; services that write several rows (create project + 3 categories, reorder) run in one transaction. |
| Logging | Python `logging` with one line per request: method, path, status, duration. |
| CORS | In development the Vite dev server proxies `/api` to FastAPI, so the browser sees one origin and no CORS setup is needed. |
| Testing | Backend: pytest against a real PostgreSQL test database, created fresh per test run; unit tests for services and progress, API tests for each endpoint. Frontend: Vitest for components and hooks. Target: every business rule in documents 1 and 4 has at least one test. |
| Quality gate | Before each merge: Ruff, pytest, ESLint, TypeScript `tsc --noEmit`, Vitest. Later these run in GitHub Actions. |

**How one request flows** (ticking a task done)

1. React calls `PATCH /api/v1/tasks/{id}` through the typed API client; TanStack Query sends it.
2. FastAPI's `tasks/router.py` validates the body with Pydantic and checks the session cookie.
3. `tasks/service.py` updates status and `completed_at` in one transaction through `tasks/repository.py`.
4. The service asks `progress/service.py` for the new progress of the task's section, phase, category and project.
5. The router returns `{ task, progress }`; TanStack Query updates its cache and every progress bar re-renders.
