# MyTrack 1 – Requirements Review and Open Decisions

Dec 6, 2026 · @Pranay

## Purpose

The agreed requirements are clear enough to design from, but 12 decisions are still open and each one changes the database schema or the screens. Answer the questions in the Open decisions section before we finalize documents 2 to 4.

This is document 1 of 6 in the MyTrack planning set:

1. Requirements Review and Open Decisions (this document)
2. UI Design: Screens and Flows
3. Database Schema
4. API Contract
5. Architecture and Technology Blueprint
6. Development Roadmap and TODO Checklist

Nothing here changes an agreed requirement. Where something is unclear, it is written as a question with a recommended answer, and the other documents assume the recommendation until you decide otherwise.

## Agreed requirements

These are the requirements from the project instructions, restated with an ID so the other documents can refer to them.

| ID | Area | Requirement |
| --- | --- | --- |
| R1 | Users | Single-user personal web application |
| R2 | Projects | Support multiple projects |
| R3 | Categories | Each project has its own customizable categories |
| R4 | Categories | New projects start with default categories: Work, Bugs, Learning |
| R5 | Categories | Create, edit, delete, rename and reorder categories |
| R6 | Hierarchy | A category can contain optional sections |
| R7 | Hierarchy | A section can contain optional phases |
| R8 | Tasks | A task lives either directly under a category or inside a phase |
| R9 | Tasks | Tasks have status, priority, description, due date and notes |
| R10 | Progress | Progress is calculated automatically at task, phase, section, category and project level |
| R11 | Stack | React + TypeScript + Vite + Tailwind CSS frontend |
| R12 | Stack | Python + FastAPI REST backend |
| R13 | Stack | PostgreSQL database |
| R14 | Architecture | Modular monolith |
| R15 | Categories | *(version 1.2)* A category can also exist on its own, outside any project (a standalone category). It behaves like a project category, appears on the Dashboard and in the sidebar, and can be moved into a project and back |

The hierarchy the requirements describe is:

```
Project
└── Category            (Work, Bugs, Learning, ...)
    ├── Task            (task directly under a category)
    └── Section         (optional)
        └── Phase       (optional)
            └── Task
```

From version 1.2 a **standalone category** can also sit outside any project; everything below it is the same.

## Glossary

| Term | Meaning | Example |
| --- | --- | --- |
| Project | The top-level thing you track | "VSP Phone onboarding" |
| Category | A bucket inside one project; each project has its own list | Work, Bugs, Learning, "Infra" |
| Section | An optional stage inside a category | "Section 1: Fundamentals" under Learning |
| Phase | An optional group inside a section | "Dart basics" under Section 1 |
| Task | A single checklist item with status, priority, dates and notes | "Read Flutter widget docs" |
| Standalone category | *(v1.2)* A category that belongs to no project; it holds tasks, sections and phases like any category | "Notes", "Reading list" |
| Container | Any level that holds tasks: category, section or phase |  |
| Progress | Percentage of finished work at a level, calculated, never typed in | Learning 40% |

**Display names vs code names.** The screens use the words above (category › section › phase). The database, API and code keep the original names: the UI **Section** is `phases` (`/phases`, `phase_id`, `PhaseNode`) and the UI **Phase** is `sections` (`/sections`, `section_id`, `SectionNode`). Documents 3, 4 and 5 use the code names. Only display text was swapped (decision of 2026-12-13); no schema or API change.

## Open decisions

Twelve questions are not answered by the requirements. Each has a recommendation; the other five documents assume it until you choose otherwise. Comment on any row to change it.

### Hierarchy rules

| ID | Question | Recommendation | Why it matters |
| --- | --- | --- | --- |
| D1 | Can a section hold tasks directly, without a phase? | No, keep the agreed rule: tasks live under a category or a phase | Changes which parent a task row may point to |
| D2 | Can a phase exist directly under a category, without a section? | No, phases only live inside sections (as agreed) | Same as D1 |
| D3 | Can one category hold direct tasks and sections at the same time? | Yes, both can sit side by side | Screens must show both groups |
| D4 | Which levels can be reordered? | Categories (agreed), plus sections, phases and tasks using the same drag-and-drop | One shared `position` column instead of four different mechanisms |
| D5 | Can a task be moved to another category or phase? | Yes, inside the same project only | Needs a "move" API endpoint |

### Task fields

| ID | Question | Recommendation | Why it matters |
| --- | --- | --- | --- |
| D6 | What are the status values? | To do, In progress, Blocked, Done | Fixed list in the database and the UI |
| D7 | What are the priority values? | Low, Medium, High (default Medium) | Same as D6 |
| D8 | Are notes one text field or a list of dated entries? | One Markdown text field per task; a dated log can come later | One column versus a separate notes table |

### Progress

| ID | Question | Recommendation | Why it matters |
| --- | --- | --- | --- |
| D9 | How is progress counted? | Done tasks divided by all tasks below that level, so a big phase weighs more than a small one | Defines the core calculation (see document 5) |
| D10 | Does "In progress" or "Blocked" count as partly done? | No, a task is 0% until Done, then 100% | Keeps the numbers honest and simple |

### Data safety and access

| ID | Question | Recommendation | Why it matters |
| --- | --- | --- | --- |
| D11 | What happens when you delete a category, section or phase that has tasks? | Show a confirmation with the task count, then delete everything below it; projects get an Archive option instead of instant delete | Avoids losing a month of notes by one click |
| D12 | Does the single user log in? | Yes, one account with a password, because the app will run in a browser and may be hosted online later | Adds an auth module and a users table |

### Standalone categories (version 1.2)

Decided on 2026-12-13.

| ID | Question | Decision | Why it matters |
| --- | --- | --- | --- |
| D13 | How are standalone categories stored? | A category's `project_id` becomes optional (null = standalone) | Keeps one category model; sections, phases and tasks need no change |
| D14 | Do standalone tasks show in Overdue and Due-soon? | Yes, labelled "Standalone › Category" | One daily check-in list |
| D15 | Can a category move between a project and standalone? | Yes, both directions; the target project must not be archived and must not already have a category with that name | Moving keeps all tasks, sections and phases |
| D16 | Do standalone categories appear in the sidebar? | Yes, in a "Categories" group below Projects | Quick access like projects |

### Smaller questions

- Do projects need fields beyond name and description, such as a colour, start date or target date? Recommendation: name, description, colour, status (Active or Archived).
- Should a new project always get Work, Bugs and Learning, or should you be able to untick them at creation? Recommendation: always created, then fully editable or deletable.
- Is a cross-project view needed in version 1, such as "due this week" or "overdue"? Recommendation: yes, a simple Dashboard listing overdue and due-soon tasks.
- Where will it run? Recommendation: on your laptop with Docker for PostgreSQL first; choose hosting after version 1.

## Out of scope for version 1

These are left out on purpose to keep version 1 small. Any of them can be added later without redesigning the core.

- Multiple users, sharing or teams
- Subtasks inside a task
- Tags or labels across projects
- File attachments
- Reminders, emails or push notifications
- Recurring tasks
- Time tracking
- Mobile app (the web app should still work on a phone screen)
- Import or export
