# MyTrack 4 – API Contract

Dec 6, 2026 · @Pranay

## Conventions

The MyTrack API is a JSON REST API under `/api/v1`, with 31 endpoints across 7 resources plus a health check. FastAPI generates live documentation from this contract at `/docs` (Swagger UI), so the frontend and backend always share one source of truth.

| Topic | Rule |
| --- | --- |
| Base URL | `/api/v1` (local: `http://localhost:8000/api/v1`) |
| Format | JSON in and out; field names in `snake_case` |
| IDs | UUID strings |
| Dates | `due_date` as `YYYY-MM-DD`; timestamps as ISO 8601 UTC, e.g. `2026-12-06T06:00:00Z` |
| Auth | `POST /auth/login` sets an HttpOnly session cookie (a signed JWT); every other endpoint needs it |
| Create | `POST` returns `201 Created` and the new object |
| Update | `PATCH` with only the changed fields; returns `200` and the full object |
| Delete | `DELETE` returns `204 No Content` |
| Reorder | `PUT .../order` with the full list of IDs in the new order |
| Lists | Small lists (categories, phases) are returned whole, already sorted by `position`; no pagination needed for one user |

**Why `snake_case` in JSON?** Python and PostgreSQL use it, so the backend needs no conversion. The frontend's typed API client maps it once; the alternative is a camelCase alias on every Pydantic model.

**Why a cookie instead of a token in localStorage?** An HttpOnly cookie cannot be read by JavaScript, so a script injected into the page cannot steal it. It is the same idea as `express-session` in Node.

**Status codes used**

| Code | Meaning in MyTrack |
| --- | --- |
| 200 | Success with a body |
| 201 | Created |
| 204 | Deleted, no body |
| 401 | Not logged in or session expired |
| 404 | The ID does not exist |
| 409 | Conflict, e.g. a category name already used in this project |
| 422 | Validation failed (FastAPI's default for bad input) |
| 500 | Unexpected server error |

## Endpoints

Create endpoints are nested under their parent (`POST /categories/{id}/phases`), while read, update and delete use the object's own ID (`PATCH /phases/{id}`). This keeps URLs short and means you never need the full chain of IDs to edit one item.

### Auth

| Method | Path | Purpose |
| --- | --- | --- |
| POST | /auth/login | Email + password, sets the session cookie |
| POST | /auth/logout | Clears the cookie |
| GET | /auth/me | Returns the logged-in user, or 401 |

### Projects

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /projects?status=active | List projects with their overall progress |
| POST | /projects | Create a project and its 3 default categories |
| GET | /projects/{id} | One project's fields |
| PATCH | /projects/{id} | Rename, change colour, archive or restore |
| DELETE | /projects/{id} | Delete the project and everything in it |
| PUT | /projects/order | Reorder projects in the sidebar |
| GET | /projects/{id}/tree | The whole workspace: categories, phases, sections, tasks and progress at every level |

### Categories

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /projects/{id}/categories | Categories with progress, in order |
| POST | /projects/{id}/categories | Add a category |
| PATCH | /categories/{id} | Rename |
| DELETE | /categories/{id} | Delete with everything inside |
| PUT | /projects/{id}/categories/order | Reorder tabs |

**Standalone categories (version 1.2)** have `project_id: null`:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /categories | Standalone categories with progress, in order |
| POST | /categories | Add a standalone category (`{ "name" }`) |
| PUT | /categories/order | Reorder standalone categories |
| GET | /categories/{id}/tree | One category with its phases, sections, tasks and progress (the `categories[]` item shape of the project tree, plus `project_id`) |
| POST | /categories/{id}/move | Body `{ "project_id": "..." or null }`: move into a project (appended as the last tab) or out of it |

### Phases

| Method | Path | Purpose |
| --- | --- | --- |
| POST | /categories/{id}/phases | Add a phase |
| PATCH | /phases/{id} | Rename |
| DELETE | /phases/{id} | Delete with its sections and tasks |
| PUT | /categories/{id}/phases/order | Reorder phases |

### Sections

| Method | Path | Purpose |
| --- | --- | --- |
| POST | /phases/{id}/sections | Add a section |
| PATCH | /sections/{id} | Rename |
| DELETE | /sections/{id} | Delete with its tasks |
| PUT | /phases/{id}/sections/order | Reorder sections |

### Tasks

| Method | Path | Purpose |
| --- | --- | --- |
| POST | /categories/{id}/tasks | Add a task directly under a category |
| POST | /sections/{id}/tasks | Add a task inside a section |
| GET | /tasks/{id} | Full task including notes |
| PATCH | /tasks/{id} | Change any field, including status |
| DELETE | /tasks/{id} | Delete one task |
| POST | /tasks/{id}/move | Move to another category or section in the same project |
| PUT | /tasks/order | Reorder tasks inside one parent |

### Dashboard and health

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /dashboard?due\_within\_days=7 | Active projects' progress, standalone categories with progress (v1.2), overdue tasks, tasks due soon |
| GET | /health | Returns `{"status": "ok"}` and checks the database connection; no login needed |

## Request and response examples

### Create a project

`POST /api/v1/projects`

```json
{ "name": "VSP Phone Onboarding", "description": "Learn the app", "color": "#6366F1" }
```

`201 Created`

```json
{
  "id": "8f1c...",
  "name": "VSP Phone Onboarding",
  "description": "Learn the app",
  "color": "#6366F1",
  "status": "active",
  "position": 0,
  "categories": [
    { "id": "a1...", "name": "Work", "position": 0 },
    { "id": "a2...", "name": "Bugs", "position": 1 },
    { "id": "a3...", "name": "Learning", "position": 2 }
  ],
  "created_at": "2026-12-06T06:00:00Z",
  "updated_at": "2026-12-06T06:00:00Z"
}
```

### Load the workspace

`GET /api/v1/projects/{id}/tree` returns everything S3 needs in one call. Every container carries the same `progress` object.

```json
{
  "id": "8f1c...",
  "name": "VSP Phone Onboarding",
  "progress": { "done": 41, "total": 66, "percent": 62 },
  "categories": [
    {
      "id": "a3...",
      "name": "Learning",
      "progress": { "done": 11, "total": 22, "percent": 50 },
      "tasks": [ { "id": "t1...", "title": "Set up Flutter SDK", "status": "done", "priority": "high", "due_date": "2026-12-02", "position": 0 } ],
      "phases": [
        {
          "id": "p1...",
          "name": "Phase 1: Fundamentals",
          "progress": { "done": 8, "total": 10, "percent": 80 },
          "sections": [
            {
              "id": "s1...",
              "name": "Dart basics",
              "progress": { "done": 4, "total": 4, "percent": 100 },
              "tasks": [ ... ]
            }
          ]
        }
      ]
    }
  ]
}
```

Tasks in the tree leave out `description` and `notes` to keep the response small; the Task panel loads them with `GET /tasks/{id}`. `percent` is rounded down, so 99.6% shows 99% and only a truly finished group shows 100%.

### Tick a task done

`PATCH /api/v1/tasks/{id}` with `{ "status": "done" }` returns the full task with `completed_at` set, plus the updated progress of every parent so the UI can refresh the bars without reloading the tree:

```json
{
  "task": { "id": "t9...", "status": "done", "completed_at": "2026-12-06T09:12:00Z", "...": "..." },
  "progress": {
    "section":  { "id": "s2...", "done": 5, "total": 6, "percent": 83 },
    "phase":    { "id": "p1...", "done": 9, "total": 10, "percent": 90 },
    "category": { "id": "a3...", "done": 12, "total": 22, "percent": 54 },
    "project":  { "id": "8f1c...", "done": 42, "total": 66, "percent": 63 }
  }
}
```

For a task in a standalone category (v1.2), `progress.project` is `null`.

### Reorder

`PUT /api/v1/projects/{id}/categories/order`

```json
{ "ids": ["a3...", "a1...", "a2..."] }
```

The server rewrites `position` as 0, 1, 2 in that order inside one transaction and returns `204`. The list must contain exactly the category IDs of that project, otherwise `422`.

### Move a task

`POST /api/v1/tasks/{id}/move`

```json
{ "category_id": "a1...", "section_id": null, "position": 0 }
```

`section_id: null` puts it directly under the category.

## Validation and errors

Every error uses one shape, so the frontend needs one error handler:

```json
{
  "error": {
    "code": "category_name_taken",
    "message": "A category called \"Bugs\" already exists in this project.",
    "details": [ { "field": "name", "issue": "duplicate" } ]
  }
}
```

`code` is a stable machine-readable string the UI can switch on; `message` is safe to show to the user. FastAPI's built-in 422 response has a different shape, so a custom exception handler converts it into this one.

**Validation rules** (enforced by Pydantic models before anything reaches the database)

| Field | Rule | Error code |
| --- | --- | --- |
| Any `name` / `title` | Trimmed, not empty; project 120, category 80, phase and section 120, task 200 characters max | `validation_error` |
| `status` | One of `todo`, `in_progress`, `blocked`, `done` | `validation_error` |
| `priority` | One of `low`, `medium`, `high` | `validation_error` |
| `due_date` | Valid `YYYY-MM-DD` or `null` | `validation_error` |
| `color` | `#` + 6 hex digits | `validation_error` |
| `description` | 2,000 characters max | `validation_error` |
| `notes` | 50,000 characters max | `validation_error` |
| Category name | Unique within the project (or among standalone categories), ignoring case | `category_name_taken` (409) |
| Reorder `ids` | Exactly the IDs of that parent, no extras or missing | `invalid_order` (422) |
| Move target | Section must belong to the target category, same project (v1.2: or both categories standalone) | `invalid_move_target` (422) |
| Any `{id}` in the path | Must exist | `not_found` (404) |

**Two documented exceptions to the conventions**

- `PATCH /tasks/{id}` returns `{ task, progress }` instead of the bare task, because ticking a task changes 4 progress bars at once.
- `PUT /tasks/order` has no parent in the URL, because a task's parent can be a category or a section. Its body names the parent: `{ "category_id": "...", "section_id": "..." or null, "ids": [ ... ] }`.

**Versioning.** Breaking changes go to `/api/v2`; adding a new optional field is not breaking and stays in v1.

## Details fixed during implementation

These fill gaps the contract above left open; none changes an existing rule.

| Topic | Detail |
| --- | --- |
| Health path | `GET /api/v1/health` (under the base URL like every other endpoint) |
| Login | Body `{ "email", "password" }`; email is trimmed and lower-cased. Returns `200` with `{ "id", "email" }`. Wrong email or password: `401 invalid_credentials`. `/auth/logout` returns `204` and, like every endpoint except login and health, needs the cookie. |
| Not logged in | `401` with code `not_authenticated` |
| `GET /projects` | `status` is optional; without it, all projects are returned. Each item has `progress`. |
| `GET /projects/{id}` | Project fields only (no categories, no progress) |
| `PUT /projects/order` | Reorders the sidebar: `ids` must be exactly the **active** projects. Archiving or restoring a project moves it to the end of its new list. |
| Category, phase, section objects | Create and rename return the object with its parent id (`project_id`, `category_id` or `phase_id`), `position`, `created_at` and `updated_at`. |
| `POST /tasks/{id}/move` | `position` is optional (end of the target list when omitted). Returns `200` with the task. A target category that does not exist, or one in another project, is `422 invalid_move_target`. |
| `PUT /tasks/order` | A category that does not exist is `404`; a section that is not in that category is `422 invalid_order`. |
| PATCH bodies | Unknown fields and `null` for required fields (`name`, `title`, `status`, `priority`) are `422 validation_error`. |
| Validation `details` | `[{ "field": "title", "issue": "<readable message>" }]` |
| Tree tasks | `id, category_id, section_id, title, status, priority, due_date, completed_at, position` |
| Standalone categories (v1.2) | `GET /categories` and `PUT /categories/order` work on categories with `project_id = null`; `ids` must be exactly those. Category objects carry `project_id` (null when standalone). `POST /categories/{id}/move` returns `200` with the category; same-place moves are a no-op. A missing project is `404`; an archived target project is `422 invalid_move_target`; a name already used in the target is `409 category_name_taken`. |
| `GET /dashboard` | `due_within_days` is 0–365 (default 7). Response below. Only open (not done) tasks of active projects **and of standalone categories** with a due date are listed; `overdue` is before today, `due_soon` is today up to today + N days, both sorted by due date. |

```json
{
  "today": "2026-12-06",
  "projects": [ { "id": "8f1c...", "name": "VSP Phone Onboarding", "...": "...", "progress": { "done": 41, "total": 66, "percent": 62 } } ],
  "standalone_categories": [ { "id": "c9...", "project_id": null, "name": "Notes", "position": 0, "progress": { "done": 3, "total": 10, "percent": 30 } } ],
  "overdue":  [ { "id": "t1...", "title": "Read README", "status": "in_progress", "priority": "medium", "due_date": "2026-12-04",
                  "project_id": "8f1c...", "project_name": "VSP Phone Onboarding", "project_color": "#6366F1",
                  "category_id": "a3...", "category_name": "Learning", "section_id": null } ],
  "due_soon": [ ]
}
```

For a task in a standalone category, `project_id`, `project_name` and `project_color` are `null`.
