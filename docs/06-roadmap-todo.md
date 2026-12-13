# MyTrack 6 – Development Roadmap and TODO Checklist

Dec 6, 2026 · @Pranay

## How we build

MyTrack is built in 8 phases, backend before frontend, and each phase ends with a gate that must pass before the next starts.

**Status:** Phases 0–6 done; Phase 7 built and checked locally. Open: `git init` (Phase 1), running CI on GitHub, the `v1.0.0` tag, and the Phase 7 gate (one week of daily use).

**Phase rules** (from the project's Development Rules)

1. One phase at a time; a phase is closed only when its gate passes.
2. Inside a phase, one module at a time, small pull requests.
3. Schema changes only through Alembic migrations, never by hand.
4. The API contract (document 4) changes before the code does, never after.
5. Every business rule gets a test in the same pull request.
6. Tick items here as they finish; this document is the single TODO list.

**Why backend first?** The API is the contract both sides depend on. Building it first, with tests, means the frontend is written against real, working endpoints instead of guesses, which is the same order you would use for an Express + React app.

## Roadmap

> **Diagram:** MyTrack roadmap · 8 phases, 8 gates. The interactive diagram is only in the [online version of this document](https://claude.ai/artifact/M9B34xY7HB7pPQof7bcSBr).

Phases 1 to 4 build and test the whole API; phases 5 to 7 build the screens on top of it. No dates are set, because the pace depends on your learning time.

## TODO checklist

### Phase 0: Planning

- [x] Finalize product concept and architecture blueprint
- [x] Draft the six planning documents
- [x] Answer open decisions D1 to D12 and the smaller questions (document 1)
- [x] Review the UI screens and flows (document 2)
- [x] Approve the database schema (document 3)
- [x] Approve the API contract (document 4)
- [x] Approve the architecture and library choices (document 5)

**Gate:** all six documents approved; no open decision left.

### Phase 1: Project setup

- [ ] Create the Git repository with `backend/`, `frontend/`, `docs/` (folders exist; `git init` waits for the owner to check the git user)
- [x] Copy the six documents into `docs/` as Markdown
- [x] Add `docker-compose.yml` with PostgreSQL and a named volume
- [x] Scaffold the backend with uv, FastAPI, Ruff, pytest; add `GET /health`
- [x] Scaffold the frontend with Vite (React + TypeScript), Tailwind, ESLint, Prettier, Vitest
- [x] Configure the Vite proxy from `/api` to FastAPI
- [x] Add `.env.example`, `.gitignore` and a README with run instructions

**Gate:** `docker compose up`, the backend and the frontend all start; the frontend shows the health check result.

### Phase 2: Backend foundation

- [x] `core/config.py` with pydantic-settings
- [x] `core/db.py` with the SQLAlchemy engine and a per-request session dependency
- [x] Alembic set up; first migration creates `users`
- [x] Global error handler and the shared error shape
- [x] Auth module: login, logout, me, password hashing, cookie, `get_current_user`
- [x] Script to create the single user
- [x] Test database fixture for pytest
- [x] Tests for login success, wrong password, protected route without cookie

**Gate:** login works through `/docs`; auth tests pass.

### Phase 3: Core API modules

- [x] Migration for `projects`, `categories`, `phases`, `sections`, `tasks` with constraints and indexes
- [x] Projects module: CRUD, archive, reorder, default categories in one transaction
- [x] Categories module: CRUD, unique name, reorder
- [x] Hierarchy module: phases and sections CRUD and reorder
- [x] Tasks module: create under category or section, read, update, delete, move, reorder
- [x] Service rule: a task's section must belong to its category
- [x] API tests for every endpoint, including 404, 409 and 422 cases

**Gate:** every endpoint in document 4 except tree, dashboard and progress works and is tested.

### Phase 4: Progress and dashboard API

- [x] Pure `calculate(done, total)` function with unit tests (empty, none, all, rounding)
- [x] Progress query for one project using grouping sets
- [x] `GET /projects/{id}/tree` returning the nested structure with progress
- [x] `PATCH /tasks/{id}` returns updated parent progress
- [x] `GET /projects` includes each project's progress
- [x] `GET /dashboard` with overdue and due-soon tasks
- [x] Tests comparing calculated progress with hand-counted example data

**Gate:** progress numbers match the worked example in document 5.

### Phase 5: Frontend foundation

- [x] Typed API client and TypeScript types matching document 4
- [x] TanStack Query provider and React Router routes for S1 to S6
- [x] `AppLayout` with sidebar and top bar
- [x] Login screen and a protected-route wrapper
- [x] Shared components: ProgressBar, Modal, ConfirmDelete, Dropdown, StatusChip, PriorityChip
- [x] Global error and loading patterns

**Gate:** you can log in, see the sidebar with real projects and log out.

### Phase 6: Frontend features

- [x] Dashboard (S2): project cards with progress, overdue and due-soon lists
- [x] New project modal
- [x] Project workspace (S3): category tabs, direct tasks, phases, sections, progress bars
- [x] Inline add, rename, tick done, status and priority chips
- [x] Task panel (S4) with autosave and Markdown notes
- [x] Drag-and-drop reorder with dnd-kit
- [x] Move task between categories and sections
- [x] Project settings (S5) and archived projects (S6)
- [x] Component tests for task row, progress bar and Task panel

**Gate:** flows F1 to F5 in document 2 all work end to end.

### Phase 7: Polish and release v1

- [x] Responsive check at phone, tablet and laptop widths
- [x] Keyboard shortcuts (`N`, `Enter`, `Esc`)
- [x] Empty, loading and error states from document 2
- [ ] GitHub Actions running lint, type check and tests on every push (workflow written in `.github/workflows/ci.yml`; not run yet, the repository is not on GitHub)
- [x] Database backup command documented (`pg_dump`)
- [x] Update `docs/` to match what was built
- [ ] Tag release `v1.0.0` (needs the Git repository)

**Gate:** you use MyTrack daily for one week with no blocking bug.

### Phase 8: Standalone categories (v1.2)

Approved 2026-12-13 (decisions D13–D16 in document 1). Documents 1 to 5 were updated first.

- [ ] Migration: `categories.project_id` nullable; replace the unique constraint with two partial unique indexes
- [ ] Categories module: list, create, reorder, tree and move for standalone categories; name rules per scope
- [ ] Progress: category-rooted counts; `progress.project` null for standalone tasks
- [ ] Tasks: move rule (same project, or both standalone)
- [ ] Dashboard API: `standalone_categories`; standalone tasks in Overdue and Due-soon
- [ ] Frontend: types, API client, query keys, hooks that work for a project or a standalone category
- [ ] Frontend: Dashboard section and **+ New category**, sidebar "Categories" group, S7 page, Move to project / out of project
- [ ] Tests for every rule above (backend and frontend); older tests still pass

**Gate:** create a standalone category, add tasks, see it on the Dashboard and in the sidebar, rename, reorder, move it into a project and back, and delete it.

## Definition of done

A TODO item is ticked only when all of these are true:

1. The code follows the module structure in document 5.
2. Input is validated and errors use the shared error shape.
3. Tests for the new behaviour exist and pass, along with all older tests.
4. Ruff, ESLint and the TypeScript check pass with no warnings.
5. If the schema or API changed, documents 3 or 4 were updated first.
6. You can explain what the change does and why, in your own words.

A **phase** is done when every item is ticked and its gate passes. Then we update the status line at the top of this document and start the next phase.
