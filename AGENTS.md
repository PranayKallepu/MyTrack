# AGENTS.md – MyTrack coding standards

Rules for any agent or contributor writing code in this repository.
Project scope, approved stack, workflow and phase order are in [CLAUDE.md](CLAUDE.md); the planning documents in `docs/` are the source of truth. If this file and a planning document disagree, the document wins and the conflict is raised with the user (see CLAUDE.md, "Rules for changing approved requirements").

## General coding standards

- Make the smallest change that satisfies the current TODO item. No speculative features, no unrequested refactors.
- Prefer clear, boring code over clever code. The owner must be able to explain every change.
- Use the approved stack only; do not add libraries that document 5 does not list without discussion.
- Python: typed (type hints everywhere), formatted and linted with Ruff.
- TypeScript: `strict` mode, no `any` without a comment explaining why; formatted with Prettier, linted with ESLint.
- No dead code, no commented-out code, no stray `print` / `console.log`.
- Never hand-edit the database schema; use Alembic migrations.

## Clean architecture principles

Defined in document 5; the rules in short:

- Backend modules live in `backend/app/modules/<name>/` with `router.py`, `schemas.py`, `service.py`, `repository.py`, `models.py`.
- Request flow is one-way: router → service → repository → database. A repository never calls a service.
- Routers only translate HTTP to service calls. Business rules live in services. SQL lives in repositories.
- Each module owns its tables. Modules talk to each other through service functions, never another module's repository or models.
- The `progress` module is read-only. Progress is calculated on the server only; the frontend never computes it.
- Frontend: features in `src/features/<name>/`, shared UI in `src/components/`, API access only through the typed client in `src/api/`. Server data goes through TanStack Query, not ad hoc `fetch` calls in components.

## Naming conventions

| Thing | Convention |
| --- | --- |
| Python modules, functions, variables | `snake_case` |
| Python classes, Pydantic models | `PascalCase` |
| Python constants | `UPPER_SNAKE_CASE` |
| TypeScript variables, functions | `camelCase` |
| React components, TS types | `PascalCase` (file named after the component) |
| Database tables | plural `snake_case` (`tasks`) |
| Database columns, JSON fields, query params | `snake_case` |
| URLs | lowercase, plural nouns, under `/api/v1` |
| Error codes | stable `snake_case` strings (`category_name_taken`) |
| Test files | mirror the source file; `test_<name>.py`, `<Name>.test.tsx` |

The typed API client maps `snake_case` JSON to frontend types once, in `src/api/`.

## Error handling

- Services raise typed exceptions (`NotFound`, `Conflict`, `InvalidMove`, ...). One global handler converts them to the shared error shape in document 4: `{ "error": { "code", "message", "details" } }`.
- FastAPI's default 422 response is converted to that same shape.
- Use the status codes in document 4 (200, 201, 204, 401, 404, 409, 422, 500).
- `message` is safe to show the user. Never leak stack traces, SQL or secrets in responses. Unknown errors are logged with the stack trace and return a generic 500.
- Never swallow exceptions silently. Handle only what you can meaningfully handle.
- Multi-row writes (create project + default categories, reorder) run in one transaction.
- Frontend: show the loading, empty and error states defined in document 2; a failed save keeps the user's text and shows a retry label.

## Security practices

- Passwords are hashed with Argon2 (pwdlib); never stored, logged or returned in plain text.
- Session is a signed JWT in an HttpOnly, SameSite=Lax cookie. Never put tokens in `localStorage`.
- Every router except `/auth/login` and `/health` depends on `get_current_user`.
- Validate all input with Pydantic against the rules in document 4. The database constraints in document 3 are the last line of defence, not a replacement.
- Use SQLAlchemy parameter binding only; never build SQL by string concatenation.
- Render Markdown notes with `react-markdown` with raw HTML disabled.
- Secrets and URLs come from environment variables via pydantic-settings. Never commit `.env`, keys or credentials; commit `.env.example` with placeholders only.
- Do not log passwords, tokens or note contents.

## Testing requirements

- Each business rule gets a test in the same change as the code.
- Backend: pytest + FastAPI `TestClient` against a real PostgreSQL test database created fresh per run. Cover success, 401, 404, 409 and 422 paths for each endpoint.
- The pure `calculate(done, total)` progress function is tested for empty, none done, all done and rounding (`floor`).
- The rule "a task's section must belong to its category" has its own test.
- Frontend: Vitest + React Testing Library for components and hooks.
- Tests must be deterministic and independent of each other.
- Before declaring work done, run Ruff, pytest, ESLint, `tsc --noEmit` and Vitest, and report actual results.

## Documentation requirements

- If a change affects the schema or API, update document 3 or 4 **first**, with the user's agreement, then the code.
- Do not copy long content from the planning documents into code comments or other files; link to them.
- Comment the *why*, not the *what*. Public functions get a short docstring or JSDoc only where behaviour is not obvious from the name and types.
- Keep `README.md` current with run instructions as setup changes.
- Tick items in `docs/06-roadmap-todo.md` only when the definition of done is met; at the end of Phase 7, update `docs/` to match what was built.
