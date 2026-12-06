# CLAUDE.md – MyTrack

Project-level instructions: what we are building, the approved stack, and how work is sequenced.
Coding rules (style, architecture, naming, errors, security, testing, documentation) live in [AGENTS.md](AGENTS.md) and apply to everything described here.

## Project overview

MyTrack is a single-user personal web app for tracking work across multiple projects.
Hierarchy: **Project → Category → (Task | Phase → Section → Task)**. Each project has its own categories (default: Work, Bugs, Learning). Tasks have status, priority, description, due date and notes. Progress is calculated automatically at every level.

Architecture: a modular monolith. One React SPA, one FastAPI service, one PostgreSQL database.

## Read the planning documents first

Before writing or changing any code, read all six documents in `docs/`. They are the source of truth; this file only references them.

| # | File | Covers |
| --- | --- | --- |
| 1 | [docs/01-requirements.md](docs/01-requirements.md) | Requirements R1–R14, glossary, decisions D1–D12, out-of-scope list |
| 2 | [docs/02-ui-design.md](docs/02-ui-design.md) | Screens S1–S6, flows F1–F5, field rules, states, responsive rules |
| 3 | [docs/03-database-schema.md](docs/03-database-schema.md) | Tables, constraints, indexes, cascade rules, progress query |
| 4 | [docs/04-api-contract.md](docs/04-api-contract.md) | Conventions, endpoints, examples, error shape, validation rules |
| 5 | [docs/05-architecture.md](docs/05-architecture.md) | Module rules, libraries, folder structure, progress rules, cross-cutting concerns |
| 6 | [docs/06-roadmap-todo.md](docs/06-roadmap-todo.md) | Phases 0–7, gates, TODO checklist, definition of done |

The numbers match how the documents refer to each other ("document 4" = the API contract). Do not rename or renumber the files.

## Approved technology stack

Fixed by requirements R11–R14. Do not substitute.

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Python, FastAPI (REST, `/api/v1`)
- **Database:** PostgreSQL
- **Architecture:** modular monolith

Supporting libraries (SQLAlchemy 2.0, Alembic, psycopg 3, pydantic-settings, pwdlib/Argon2, PyJWT, pytest, Ruff, uv; React Router, TanStack Query, dnd-kit, react-markdown, Vitest + React Testing Library, ESLint + Prettier; Docker Compose for PostgreSQL) are listed with reasons in document 5. Adding a library not listed there requires discussion first.

## Approved decisions

The user has finalized the planning set. Treat the recommended answers to D1–D12 and the smaller questions in document 1 as approved. If a document still shows something as open or unticked (document 6, Phase 0), ask rather than guess.

## Rules for changing approved requirements

Never change an approved requirement, decision, schema, API contract, screen design or technology choice on your own. This covers anything in documents 1–6.

If code and a document conflict, or a requirement looks wrong or incomplete:

1. Stop work on that item.
2. Describe the conflict and your recommendation to the user.
3. Wait for an explicit decision.
4. Update the affected document **first**, then the code (document 6, rule 4).

Anything listed under "Out of scope for version 1" in document 1 stays out until the user says otherwise.

## Development workflow

1. Confirm the current phase and its open TODO items in document 6.
2. One phase at a time. Inside a phase, one module at a time, in small changes.
3. Before coding a module, re-read the relevant sections of documents 3, 4 and 5.
4. Write the test with the code. Every business rule gets a test in the same change (see [AGENTS.md](AGENTS.md)).
5. Schema changes only through Alembic migrations, never by hand.
6. Run the quality gate (below) before calling anything done.
7. Tick the item in document 6 only when the definition of done is met. Do not tick items that are only partly done.
8. Close a phase only when every item is ticked and its gate passes; then update the status line at the top of document 6 and stop for user review before the next phase.
9. Do not commit, push or open pull requests unless asked.

## Phase-wise implementation

Backend before frontend. The exact items and gates are in document 6; do not copy them here. Summary:

| Phase | Goal | Gate (see document 6) |
| --- | --- | --- |
| 0 | Planning | All six documents approved |
| 1 | Project setup: repo layout, Docker Compose PostgreSQL, backend and frontend scaffolds, `GET /health`, Vite proxy, `.env.example`, README | Everything starts; the frontend shows the health check |
| 2 | Backend foundation: config, DB session, Alembic, error handler, auth, create-user script, test DB fixture | Login works via `/docs`; auth tests pass |
| 3 | Core API modules: projects, categories, phases/sections, tasks | Every endpoint except tree, dashboard and progress works and is tested |
| 4 | Progress and dashboard API | Progress matches the worked example in document 5 |
| 5 | Frontend foundation: API client, routing, layout, login, shared components | Log in, see real projects, log out |
| 6 | Frontend features: S2–S6 and flows F1–F5 | F1–F5 work end to end |
| 7 | Polish and release v1.0.0 | One week of daily use with no blocking bug |

Phase 1 note: the "copy the six documents into `docs/`" item is already satisfied (the files exist there under their current names). Do not overwrite them.

## Testing and quality requirements

- Every business rule in documents 1 and 4 has at least one test.
- Backend: pytest against a real PostgreSQL test database; unit tests for services and the pure progress function; API tests for every endpoint including 401, 404, 409 and 422 cases.
- Frontend: Vitest + React Testing Library for components and hooks.
- Quality gate before any item is done: Ruff, pytest, ESLint, `tsc --noEmit`, Vitest. All pass with no warnings, and older tests still pass.
- Report test and lint results as they are. Never claim a pass you did not run.

The full definition of done is in document 6; coding-level requirements are in [AGENTS.md](AGENTS.md).

## Folder structure

As specified in document 5: `backend/`, `frontend/`, `docs/`, `tests/` (root-level, if needed for cross-app checks), `docker-compose.yml`, `README.md`. Follow that document for everything inside each app.
