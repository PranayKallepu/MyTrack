# MyTrack 2 – UI Design: Screens and Flows

Dec 6, 2026 · @Pranay

## Design principles

MyTrack has 5 screens and one slide-over panel, all inside one shared layout. The design assumes the recommendations in document 1 (Requirements Review); comment where your answer differs.

1. **One place to work.** Most time is spent in the Project workspace, so the hierarchy, progress and task details are visible together without page jumps.
2. **Progress is always visible.** Every project, category, phase and section shows a progress bar and a "done / total" count next to its name.
3. **Edit in place.** Renaming, ticking a task done and changing status happen inline. Bigger edits open the Task panel.
4. **Nothing is lost by accident.** Deletes ask for confirmation and show how many tasks will be removed.
5. **Keyboard friendly.** `N` adds a task, `Enter` saves, `Esc` closes the panel.

## Layout shell

Every screen uses the same frame, which in React is one `AppLayout` component wrapping the routed pages.

```
+----------------------------------------------------------------+
| MyTrack            [ Search ]                        [Profile] |  <- Top bar
+----------------+-----------------------------------------------+
| Dashboard      |                                               |
|                |                                               |
| PROJECTS       |            Main content area                  |
|  VSP Phone 45% |       (changes with the route)                |
|  MyTrack   10% |                                               |
|  + New project |                                               |
|                |                                               |
| Archived       |                                               |
| Settings       |                                               |
+----------------+-----------------------------------------------+
   Sidebar (fixed 240px, collapsible)
```

## Screen inventory

| # | Screen | URL | What it shows | Main actions |
| --- | --- | --- | --- | --- |
| S1 | Login | `/login` | Password form | Sign in |
| S2 | Dashboard | `/` | All active projects as cards with progress; overdue and due-in-7-days task lists | Open project, create project, open a task |
| S3 | Project workspace | `/projects/:projectId` | Category tabs, the selected category's phases, sections and tasks, progress at every level | Everything about categories, phases, sections and tasks |
| S4 | Task panel | `/projects/:projectId?task=:taskId` | Slide-over on the right of S3 with all task fields | Edit fields, write notes, move, delete |
| S5 | Project settings | `/projects/:projectId/settings` | Name, description, colour; category list with drag handles | Rename project, manage and reorder categories, archive, delete |
| S6 | Archived projects | `/archived` | Archived projects list | Restore, delete permanently |

Modals used across screens: **New project**, **New category / phase / section** (one small name form), and **Confirm delete** (shows what will be removed, for example "This deletes 2 phases, 5 sections and 34 tasks").

The Task panel has its own URL query parameter so a browser refresh or a bookmark reopens the same task, the same way a modal route works in Next.js.

## Project workspace (S3)

This is the main screen. Categories are tabs across the top; the selected category shows its direct tasks first, then its phases as collapsible blocks with sections inside.

```
+--------------------------------------------------------------------------+
| VSP Phone Onboarding                       Overall  [#######----] 62%     |
| Learn the app and take ownership           41 / 66 tasks     [Settings]   |
+--------------------------------------------------------------------------+
| [ Work 70% ] [ Bugs 50% ] [*Learning 50%*] [ Infra 0% ]  [+ Category]     |
+--------------------------------------------------------------------------+
| Learning                                  [#####-----] 50%   11 / 22      |
|                                                                          |
| TASKS IN THIS CATEGORY                                    [+ Task]       |
|  [x] Set up Flutter SDK            Done        High    Dec 02            |
|  [ ] Read project README           In progress Medium  Dec 08            |
|                                                                          |
| v Phase 1: Fundamentals                   [########--] 80%   8 / 10      |
|    v Dart basics                          [##########] 100%  4 / 4       |
|        [x] Variables and types     Done        Low     Nov 28            |
|        [x] Async and Future        Done        High    Nov 30            |
|        ...                                                               |
|    > Flutter widgets                      [######----] 67%   4 / 6       |
|    [+ Section]                                                           |
|                                                                          |
| > Phase 2: VoIP concepts                  [##--------] 20%   2 / 10      |
| [+ Phase]                                                                |
+--------------------------------------------------------------------------+
```

**How each row behaves**

- **Checkbox** marks a task Done (or back to To do). Progress bars above it update straight away.
- **Task title** click opens the Task panel (S4).
- **Status and priority** are small dropdown chips you can change without opening the panel.
- **Due date** turns red when overdue and amber when due within 2 days.
- **Phase and section headers** collapse or expand with the arrow; each has a `...` menu for Rename, Add, Delete.
- **Drag handles** (shown on hover) reorder tasks, sections, phases and category tabs.

**Filters** above the list (one row): Status, Priority, "Hide done". Filters only hide rows; progress numbers always count every task, so the numbers do not jump around while you filter.

## Task panel (S4)

The panel slides in from the right over the workspace, 480px wide, so you can still see where the task sits in the hierarchy.

```
+--------------------------------------------+
| Learning > Phase 1 > Dart basics     [x]   |  <- breadcrumb = location
|                                            |
| Async and Future                           |  <- title, click to edit
|                                            |
| Status    [ In progress v ]                |
| Priority  [ High v ]                       |
| Due date  [ 2026-12-10 ]                   |
|                                            |
| Description                                |
| +----------------------------------------+ |
| | Short summary of what "done" means     | |
| +----------------------------------------+ |
|                                            |
| Notes (Markdown)          [Edit | Preview] |
| +----------------------------------------+ |
| | - Future is like a JS Promise          | |
| | - await works the same way             | |
| +----------------------------------------+ |
|                                            |
| Created Dec 01 | Updated Dec 05            |
| [Move to...]                    [Delete]   |
+--------------------------------------------+
```

**Field rules**

| Field | Required | Input | Rule |
| --- | --- | --- | --- |
| Title | Yes | Text | 1 to 200 characters |
| Status | Yes | Dropdown | To do, In progress, Blocked, Done; default To do |
| Priority | Yes | Dropdown | Low, Medium, High; default Medium |
| Due date | No | Date picker | Any date; past dates allowed (shown as overdue) |
| Description | No | Plain text | Up to 2,000 characters |
| Notes | No | Markdown editor with preview | Up to 50,000 characters |

Saving is automatic: each field saves about 600 ms after you stop typing, and a small "Saved" label confirms it. This avoids a Save button you can forget to press.

**Other forms** are deliberately tiny: New project asks for name (required), description and colour; New category, phase or section asks only for a name.

## Key user flows

**F1. Create a project**

1. Click **+ New project** in the sidebar or on the Dashboard.
2. Enter name, optional description and colour, then Create.
3. The app opens the new workspace with Work, Bugs and Learning tabs already there, each at 0% with an empty-state hint.

**F2. Build a learning plan**

1. Open the Learning tab and click **+ Phase**, name it "Phase 1: Fundamentals".
2. Inside the phase click **+ Section**, name it "Dart basics".
3. Inside the section press `N` or click **+ Task**, type the title, press `Enter`. The cursor stays in a fresh row so you can add the next task straight away.

**F3. Work on a task**

1. Click the task title; the Task panel opens.
2. Change status to In progress, write notes, set a due date.
3. When finished, tick the checkbox. The section, phase, category and project bars update together.

**F4. Manage categories**

1. Open Project settings (S5).
2. Rename by clicking a category name; reorder by dragging; add with **+ Category**.
3. Delete opens Confirm delete with the counts; confirming removes the category and everything inside it.

**F5. Daily check-in**

1. Open the Dashboard.
2. Read the Overdue and Due in 7 days lists across all projects.
3. Click a task to jump to its workspace with the Task panel open.

## States and responsive rules

| State | What the user sees |
| --- | --- |
| Empty project list | Illustration-free card: "No projects yet" + **Create your first project** button |
| Empty category, phase or section | One grey line, "No tasks yet. Press N to add one." Progress shows "0 / 0" and an empty bar, not 0% red |
| Loading | Grey skeleton rows in the shape of the list, never a full-page spinner |
| Save failed | The field keeps your text, a red "Not saved, retry" label appears beside it |
| Server down | A banner at the top: "Can't reach the server. Changes will not be saved." |
| Not found | "This project no longer exists" + link back to Dashboard |

**Responsive rules (Tailwind breakpoints)**

- `lg` (1024px and up): sidebar visible, Task panel slides over the right side.
- `md` (768px to 1023px): sidebar collapses to icons, Task panel takes 60% of width.
- Below `md` (phones): sidebar becomes a menu button, category tabs scroll sideways, Task panel opens full screen.

**Visual basics**: Tailwind's default palette, one accent colour (indigo), green for Done, amber for due soon, red for overdue and errors. Light and dark themes (issue #1): a Light / Dark / System selector in the top bar, default System, saved in the browser; status colours keep their meaning in both themes.

## As built (version 1)

Details settled while building the screens; the design above is unchanged.

- **Search** in the top bar filters the sidebar's project list by name. There is no search API in version 1.
- **Settings** in the sidebar appears while a project is open and leads to that project's settings (S5); there is no app-wide settings screen.
- The selected category tab is kept in the URL (`/projects/:projectId?category=:categoryId`), next to `?task=`, so refresh and Dashboard links land on the right tab.
- **`N`** opens the add row of the selected category's own task list. Inside a section, use its **+ Task** button (or "Add task" in the `...` menu); after that, `Enter` keeps adding there.
- Phase and section names are renamed by clicking them, or through **Rename** in the `...` menu; categories are renamed in S5.
- Drag handles sit on the left of tasks, sections, phases, category tabs, S5 category rows and sidebar projects. They also work from the keyboard: focus the handle, press Space, use the arrow keys, then Space again. Dragging is turned off while list filters or the sidebar search are active, because hidden rows would make the new position unclear.
- Moving a task to another category or section is done with **Move to…** in the Task panel.
