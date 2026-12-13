# MyTrack 3 – Database Schema

Dec 6, 2026 · @Pranay

## Key design decisions

MyTrack needs 6 PostgreSQL tables: `users`, `projects`, `categories`, `phases`, `sections` and `tasks`. Progress is never stored; it is calculated from task statuses when read. The schema assumes the recommendations in document 1 (D1 to D12).

| # | Decision | Why | Alternative we rejected |
| --- | --- | --- | --- |
| DB1 | One table per level (categories, phases, sections) | Each level has fixed, known rules; simple foreign keys and simple SQL | One generic self-referencing `nodes` table: flexible, but rules like "sections only inside phases" become hard to enforce |
| DB2 | Every task stores `category_id`, plus an optional `section_id` | Answers "all tasks in this category" with one indexed query, whether the task is direct or inside a section | Storing only one parent and joining up the tree every time |
| DB3 | Progress is calculated, not stored | No stale numbers; for one user the counts are cheap (thousands of rows, not millions) | A `progress` column updated by triggers: faster reads but easy to get out of sync |
| DB4 | UUID primary keys (`gen_random_uuid()`) | Safe to show in URLs, no guessable IDs, easy to create on the client later | `SERIAL` integers: smaller, but leak counts and collide when merging data |
| DB5 | Status and priority as `TEXT` + `CHECK` constraint | Adding a new value is a one-line migration | PostgreSQL `ENUM` types: altering them inside migrations is awkward |
| DB6 | `position INTEGER` on every orderable row | One reorder approach for categories, phases, sections and tasks | Linked list (`previous_id`): harder to query in order |
| DB7 | `created_at` and `updated_at` as `TIMESTAMPTZ` on every table | Time zones stay correct; useful for sorting and debugging | `TIMESTAMP` without time zone |

Think of DB2 like a React component that receives both `categoryId` and an optional `sectionId` as props: the page can filter by category without walking up the tree.

## Entity relationship diagram

> **Diagram:** MyTrack tables · 6 tables, 5 relationships. The interactive diagram is only in the [online version of this document](https://claude.ai/artifact/TBgeL7JqwNAHJGYSF4n8oy).

Read it top to bottom: a project has categories (from v1.2 a category may also have no project), a category may have phases, a phase may have sections. Tasks always point to a category and optionally to a section.

## Tables and columns

Every table also has `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()` and `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`. They are left out of the lists below to keep them short.

### users

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| email | TEXT | No | Unique; used to log in |
| password\_hash | TEXT | No | Argon2 or bcrypt hash, never the plain password |

Only one row is expected (D12). Projects do not reference users, because the app is single-user.

### projects

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| name | VARCHAR(120) | No | Must not be blank |
| description | TEXT | Yes |  |
| color | VARCHAR(7) | Yes | Hex like `#6366F1` |
| status | TEXT | No | `active` or `archived`; default `active` |
| position | INTEGER | No | Order in the sidebar |

### categories

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| project\_id | UUID | Yes | FK to projects; null means a standalone category (v1.2) |
| name | VARCHAR(80) | No | Unique within one project, or among standalone categories when `project_id` is null |
| position | INTEGER | No | Tab order |

### phases

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| category\_id | UUID | No | FK to categories |
| name | VARCHAR(120) | No |  |
| position | INTEGER | No | Order inside the category |

### sections

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| phase\_id | UUID | No | FK to phases |
| name | VARCHAR(120) | No |  |
| position | INTEGER | No | Order inside the phase |

### tasks

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| category\_id | UUID | No | FK to categories; always set |
| section\_id | UUID | Yes | FK to sections; null means a direct category task |
| title | VARCHAR(200) | No |  |
| status | TEXT | No | `todo`, `in_progress`, `blocked`, `done`; default `todo` |
| priority | TEXT | No | `low`, `medium`, `high`; default `medium` |
| description | TEXT | Yes | Up to 2,000 characters (checked in the API) |
| notes | TEXT | Yes | Markdown, up to 50,000 characters (checked in the API) |
| due\_date | DATE | Yes | A date without time, so no time-zone surprises |
| completed\_at | TIMESTAMPTZ | Yes | Set when status becomes `done`, cleared otherwise |
| position | INTEGER | No | Order inside its parent |

## Constraints, indexes and delete behaviour

**Constraints in the database** (the last line of defence, even if the API has a bug):

```sql
-- tasks
CHECK (status IN ('todo', 'in_progress', 'blocked', 'done'))
CHECK (priority IN ('low', 'medium', 'high'))
CHECK (length(trim(title)) > 0)

-- categories: no duplicate names in one project (v1.2: two partial unique indexes,
-- because PostgreSQL treats NULLs as distinct in a plain UNIQUE constraint)
UNIQUE (project_id, name) WHERE project_id IS NOT NULL
UNIQUE (name)             WHERE project_id IS NULL

-- projects
CHECK (status IN ('active', 'archived'))
```

**Rule checked in the service layer, not the database:** when a task has a `section_id`, that section must belong to a phase in the same `category_id`. PostgreSQL cannot check this with a simple constraint across three tables, so the task service validates it before every insert or move, and a test covers it.

**Foreign keys and deletes** all use `ON DELETE CASCADE`, matching decision D11 (confirm, then delete everything below):

| Child | Parent | On parent delete |
| --- | --- | --- |
| categories.project\_id (nullable) | projects | Cascade |
| phases.category\_id | categories | Cascade |
| sections.phase\_id | phases | Cascade |
| tasks.category\_id | categories | Cascade |
| tasks.section\_id | sections | Cascade |

Cascade means PostgreSQL removes the children automatically, the same as deleting a folder removes its files. The UI's confirmation step (document 2) is what protects you from mistakes.

**Indexes**

| Index | Used by |
| --- | --- |
| categories (project\_id, position) | Load a project's tabs in order; also lists standalone categories (`project_id` null) |
| categories (project\_id, name) WHERE project\_id IS NOT NULL; categories (name) WHERE project\_id IS NULL | Unique names (v1.2) |
| phases (category\_id, position) | Load a category's phases |
| sections (phase\_id, position) | Load a phase's sections |
| tasks (category\_id) | Category progress and lists |
| tasks (section\_id, position) | Section task lists |
| tasks (due\_date) WHERE status <> 'done' | Dashboard overdue and due-soon lists |

PostgreSQL does not index foreign keys automatically, unlike primary keys, so these indexes are needed even for a small app.

## Reading progress from the schema

Every level's progress is the same formula over a different group of tasks (decisions D9 and D10):

```latex
\text{progress} = \frac{\text{tasks with status done}}{\text{all tasks in the group}} \times 100
```

If a group has no tasks, progress is shown as "0 / 0" with an empty bar, never as a divide-by-zero error.

| Level | Which tasks count |
| --- | --- |
| Task | Just itself: 0% or 100% |
| Section | `tasks.section_id = :section_id` |
| Phase | Tasks whose section belongs to the phase |
| Category | `tasks.category_id = :category_id` (direct tasks and tasks in sections) |
| Project | Tasks whose category belongs to the project |
| Standalone category | Same as Category; standalone tasks are in no project total |

One query returns the whole project's progress tree at once, so opening a workspace costs one round trip:

```sql
SELECT
  t.category_id,
  s.phase_id,
  t.section_id,
  COUNT(*)                                   AS total,
  COUNT(*) FILTER (WHERE t.status = 'done')  AS done
FROM tasks t
JOIN categories c ON c.id = t.category_id
LEFT JOIN sections s ON s.id = t.section_id
WHERE c.project_id = :project_id
GROUP BY GROUPING SETS (
  (t.category_id),
  (t.category_id, s.phase_id),
  (t.category_id, s.phase_id, t.section_id),
  ()
);
```

`GROUPING SETS` is like running four `GROUP BY` queries in one: per category, per phase, per section, and the empty set `()` for the project total. The backend turns these rows into the nested JSON that the API returns (document 4).

## Example data walkthrough

Here is the Learning category from the workspace mock-up in document 2, as rows:

| Table | Row | Key columns |
| --- | --- | --- |
| projects | VSP Phone Onboarding | status = active |
| categories | Learning | project\_id = VSP Phone, position = 2 |
| phases | Phase 1: Fundamentals | category\_id = Learning, position = 0 |
| sections | Dart basics | phase\_id = Phase 1, position = 0 |
| tasks | Set up Flutter SDK | category\_id = Learning, section\_id = null, status = done |
| tasks | Async and Future | category\_id = Learning, section\_id = Dart basics, status = done |

The progress query returns, for example, a row with `phase_id = Phase 1, section_id = null, total = 10, done = 8`, which becomes "Phase 1: 80%". Rows where `phase_id` is null at the phase level are the direct category tasks; the backend skips them when building phase progress, because they belong to no phase.

**Creating a project** inserts 1 project row and 3 category rows (Work position 0, Bugs position 1, Learning position 2) in one database transaction, so you never end up with a project missing its default categories.
