# MyTrack 2 – UI Design: Screens and Flows

Dec 6, 2026 · @Pranay

## Design principles

MyTrack has 5 screens and one slide-over panel, all inside one shared layout. The design assumes the recommendations in document 1 (Requirements Review); comment where your answer differs.

1. **One place to work.** Most time is spent in the Project workspace, so the hierarchy, progress and task details are visible together without page jumps.
2. **Progress is always visible.** Every project, category, section and phase shows a progress bar and a "done / total" count next to its name.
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
| CATEGORIES     |                                               |
|  Notes      30% |                                               |
| Archived       |                                               |
| Settings       |                                               |
+----------------+-----------------------------------------------+
   Sidebar (fixed 240px, collapsible)
```

## Screen inventory

| # | Screen | URL | What it shows | Main actions |
| --- | --- | --- | --- | --- |
| S1 | Login | `/login` | Password form | Sign in |
| S2 | Dashboard | `/` | All active projects as cards with progress; standalone categories as visibly different cards (v1.2); overdue and due-in-7-days task lists | Open project or category, create project, create category, open a task |
| S3 | Project workspace | `/projects/:projectId` | Category tabs, the selected category's sections, phases and tasks, progress at every level | Everything about categories, sections, phases and tasks |
| S4 | Task panel | `/projects/:projectId?task=:taskId` | Slide-over on the right of S3 with all task fields | Edit fields, write notes, move, delete |
| S5 | Project settings | `/projects/:projectId/settings` | Name, description, colour; category list with drag handles | Rename project, manage and reorder categories, archive, delete |
| S6 | Archived projects | `/archived` | Archived projects list | Restore, delete permanently |
| S7 | Standalone category | `/categories/:categoryId` | *(v1.2)* One category outside any project: its tasks, sections and phases, filters and progress, with the Task panel (`?task=`) | Same as S3 for one category, plus Rename, Move to project…, Delete |

Modals used across screens: **New project**, **New category / section / phase** (one small name form; **New category** is also used for standalone categories), **Move to project** (a project dropdown, v1.2), and **Confirm delete** (shows what will be removed, for example "This deletes 2 sections, 5 phases and 34 tasks").

The Task panel has its own URL query parameter so a browser refresh or a bookmark reopens the same task, the same way a modal route works in Next.js.

## Project workspace (S3)

This is the main screen. Categories are tabs across the top; the selected category shows its direct tasks first, then its sections as collapsible blocks with phases inside.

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
| v Section 1: Fundamentals                 [########--] 80%   8 / 10      |
|    v Dart basics                          [##########] 100%  4 / 4       |
|        [x] Variables and types     Done        Low     Nov 28            |
|        [x] Async and Future        Done        High    Nov 30            |
|        ...                                                               |
|    > Flutter widgets                      [######----] 67%   4 / 6       |
|    [+ Phase]                                                             |
|                                                                          |
| > Section 2: VoIP concepts                [##--------] 20%   2 / 10      |
| [+ Section]                                                              |
+--------------------------------------------------------------------------+
```

**How each row behaves**

- **Checkbox** marks a task Done (or back to To do). Progress bars above it update straight away.
- **Task title** click opens the Task panel (S4).
- **Status and priority** are small dropdown chips you can change without opening the panel.
- **Due date** turns red when overdue and amber when due within 2 days.
- **Section and phase headers** collapse or expand with the arrow; each has a `...` menu for Rename, Add, Delete.
- **Drag handles** (shown on hover) reorder tasks, phases, sections and category tabs.

**Filters** above the list (one row): Status, Priority, "Hide done". Filters only hide rows; progress numbers always count every task, so the numbers do not jump around while you filter.

## Task panel (S4)

The panel slides in from the right over the workspace, 480px wide, so you can still see where the task sits in the hierarchy.

```
+--------------------------------------------+
| Learning > Section 1 > Dart basics   [x]   |  <- breadcrumb = location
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

**Other forms** are deliberately tiny: New project asks for name (required), description and colour; New category, section or phase asks only for a name.

## Key user flows

**F1. Create a project**

1. Click **+ New project** in the sidebar or on the Dashboard.
2. Enter name, optional description and colour, then Create.
3. The app opens the new workspace with Work, Bugs and Learning tabs already there, each at 0% with an empty-state hint.

**F2. Build a learning plan**

1. Open the Learning tab and click **+ Section**, name it "Section 1: Fundamentals".
2. Inside the section click **+ Phase**, name it "Dart basics".
3. Inside the phase press `N` or click **+ Task**, type the title, press `Enter`. The cursor stays in a fresh row so you can add the next task straight away.

**F3. Work on a task**

1. Click the task title; the Task panel opens.
2. Change status to In progress, write notes, set a due date.
3. When finished, tick the checkbox. The phase, section, category and project bars update together.

**F4. Manage categories**

1. Open Project settings (S5).
2. Rename by clicking a category name; reorder by dragging; add with **+ Category**.
3. Delete opens Confirm delete with the counts; confirming removes the category and everything inside it.

**F5. Daily check-in**

1. Open the Dashboard.
2. Read the Overdue and Due in 7 days lists across all projects.
3. Click a task to jump to its workspace with the Task panel open.

**F6. Standalone category (v1.2)**

1. On the Dashboard (or in the sidebar) click **+ New category**, enter a name, Create. No project is chosen.
2. The new category appears under "Standalone categories" on the Dashboard and in the sidebar "Categories" group; click it to open S7.
3. Work in it exactly as in a project category (add sections, phases and tasks).
4. Rename, reorder (drag on the Dashboard or in the sidebar) and delete from its `...` menu. **Move to project…** puts it into an active project as a new last tab; **Move out of project** in a project category's menu makes it standalone. A name already used in the target is refused.

## States and responsive rules

| State | What the user sees |
| --- | --- |
| Empty project list | Illustration-free card: "No projects yet" + **Create your first project** button |
| No standalone categories | A short line under the Standalone heading: "No standalone categories yet" + **+ New category** |
| Empty category, section or phase | One grey line, "No tasks yet. Press N to add one." Progress shows "0 / 0" and an empty bar, not 0% red |
| Loading | Grey skeleton rows in the shape of the list, never a full-page spinner |
| Save failed | The field keeps your text, a red "Not saved, retry" label appears beside it |
| Server down | A banner at the top: "Can't reach the server. Changes will not be saved." |
| Not found | "This project no longer exists" + link back to Dashboard |
| Unexpected error | If a screen fails to draw, a full-page message "Something went wrong" with a **Reload** button replaces the blank page |

**Responsive rules (Tailwind breakpoints)**

- `lg` (1024px and up): sidebar visible, Task panel slides over the right side.
- `md` (768px to 1023px): sidebar collapses to icons, Task panel takes 60% of width.
- Below `md` (phones): sidebar becomes a menu button, category tabs scroll sideways (the **+ Category** button stays pinned at the right), Task panel opens full screen.
- Below `sm` (under 640px) the top bar fits one row at 320px: the search box becomes a magnifier button that opens the menu drawer with a filter box at its top, the theme selector moves into the profile menu, and the avatar and menu button are 44px. The page never scrolls sideways at 320 to 414px.
- Below `md`, every tap target is at least 44px tall: status, priority and filter selects, checkboxes, drag handles (always visible, because there is no hover), tabs, **+ Section / + Phase / + Task**, block arrows and `...` menus. Desktop sizes are unchanged. The project header's Overall bar and Settings link wrap onto a second line when they do not fit.

**Icons**: one icon set, Lucide (`lucide-react`), 16px, drawn in the text colour. They replace the old emoji and glyph characters (search, sidebar entries, collapse arrow, drag handle, `...` menu) and add a leading icon to the **+ Task / + Section / + Phase / + Category / + New project / + New category** buttons, the project **Settings** link and **Log out**. Icons are decorative (`aria-hidden`); every control keeps its text or `aria-label`.

**Selects**: every native select (status and priority chips, filters, theme, Task panel, move dialogs) shares one look: 12px left and 32px right padding (room for the arrow), 6px top and bottom, 14px text, rounded corners, 1px border (transparent on the coloured chips), and at least 44px tall below `md`. It lives in `frontend/src/components/selectStyle.ts`.

**Visual basics**: Tailwind's default palette, one accent colour (`primary`, the MyTrack logo blue: `primary-500` = `#178DD9`, buttons and links use `primary-600` = `#0170B0` so white text passes WCAG AA; the full scale lives in `frontend/src/index.css`), green for Done, amber for due soon, red for overdue and errors. Light and dark themes (issue #1): a Light / Dark / System selector in the top bar, default System, saved in the browser; status colours keep their meaning in both themes.

## As built (version 1)

Details settled while building the screens; the design above is unchanged.

- **Search** in the top bar filters the sidebar's project list by name. There is no search API in version 1.
- **Settings** in the sidebar appears while a project is open and leads to that project's settings (S5); there is no app-wide settings screen.
- The selected category tab is kept in the URL (`/projects/:projectId?category=:categoryId`), next to `?task=`, so refresh and Dashboard links land on the right tab.
- **`N`** opens the add row of the selected category's own task list. Inside a phase, use its **+ Task** button (or "Add task" in the `...` menu); after that, `Enter` keeps adding there.
- Section and phase names are renamed by clicking them, or through **Rename** in the `...` menu; categories are renamed in S5.
- Drag handles sit on the left of tasks, phases, sections, category tabs, S5 category rows and sidebar projects. They also work from the keyboard: focus the handle, press Space, use the arrow keys, then Space again. Dragging is turned off while list filters or the sidebar search are active, because hidden rows would make the new position unclear.
- Moving a task to another category or phase is done with **Move to…** in the Task panel.
- **Standalone categories (v1.2):** Dashboard cards use a dashed border, a "Category" badge and no colour dot, so they cannot be mistaken for projects. Overdue and Due-soon rows for standalone tasks read "Standalone › Category" and link to `/categories/:categoryId?task=:taskId`. Tasks can move only between categories of the same project, or between standalone categories. There is no archive state for standalone categories.
