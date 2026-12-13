import { Archive, Folder, LayoutDashboard, Plus, Settings } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { NavLink, useMatch } from 'react-router'
import SortableList, { DragHandle } from '../components/SortableList'
import { ColorDot } from '../features/projects/ColorPicker'
import {
  useReorderStandalone,
  useStandaloneCategories,
} from '../features/categories/useStandaloneCategories'
import { useProjects, useReorderProjects } from '../features/projects/useProjects'

interface Props {
  search: string
  onSearchChange: (value: string) => void
  /** Changes whenever the phone search button asks the filter box to take focus. */
  searchFocusRequest: number
  onNewProject: () => void
  onNewCategory: () => void
  onNavigate: () => void
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${
    isActive ? 'bg-primary-50 font-medium text-primary-700' : 'text-gray-700 hover:bg-gray-100'
  }`

export default function Sidebar({
  search,
  onSearchChange,
  searchFocusRequest,
  onNewProject,
  onNewCategory,
  onNavigate,
}: Props) {
  const filterRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (searchFocusRequest > 0) filterRef.current?.focus()
  }, [searchFocusRequest])

  const projects = useProjects('active')
  const reorder = useReorderProjects()
  const categories = useStandaloneCategories()
  const reorderCategories = useReorderStandalone()
  const inProject = useMatch('/projects/:projectId/*')
  const query = search.trim().toLowerCase()
  const visible = (projects.data ?? []).filter((p) => p.name.toLowerCase().includes(query))
  const visibleCategories = (categories.data ?? []).filter((c) =>
    c.name.toLowerCase().includes(query),
  )

  return (
    <nav aria-label="Main" className="flex h-full flex-col gap-4 overflow-y-auto p-3">
      {/* Phones only: the top bar search is hidden below sm, so the drawer carries a filter. */}
      <input
        ref={filterRef}
        type="search"
        aria-label="Filter projects"
        placeholder="Search projects"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        className="w-full rounded-md border border-gray-300 px-3 py-3 text-sm focus:border-primary-500 focus:outline-none sm:hidden"
      />

      <NavLink to="/" end className={linkClass} onClick={onNavigate}>
        <LayoutDashboard size={16} className="shrink-0" />
        <span className="sidebar-label">Dashboard</span>
      </NavLink>

      <div>
        <h2 className="sidebar-label mb-1 px-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
          Projects
        </h2>
        {projects.isPending && <p className="sidebar-label px-2 text-sm text-gray-400">Loading…</p>}
        {projects.isError && (
          <p className="sidebar-label px-2 text-sm text-red-600">Could not load projects.</p>
        )}
        <SortableList
          items={visible}
          // Reordering a filtered list would drop the hidden ids, so only allow it unfiltered.
          onReorder={(ids) => !query && reorder.mutate(ids)}
          renderItem={(project, handle) => (
            <div className="group flex items-center">
              <NavLink
                to={`/projects/${project.id}`}
                className={(state) => `${linkClass(state)} min-w-0 flex-1`}
                onClick={onNavigate}
                title={project.name}
              >
                <ColorDot color={project.color} />
                <span className="sidebar-label flex-1 truncate">{project.name}</span>
                <span className="sidebar-label text-xs text-gray-500 tabular-nums">
                  {project.progress.total ? `${project.progress.percent}%` : '–'}
                </span>
              </NavLink>
              {!query && (
                <span className="sidebar-label">
                  <DragHandle handle={handle} label={`Reorder ${project.name}`} />
                </span>
              )}
            </div>
          )}
        />
        <button
          type="button"
          onClick={onNewProject}
          className="mt-1 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-primary-600 hover:bg-primary-50"
        >
          <Plus size={16} className="shrink-0" />
          <span className="sidebar-label">New project</span>
        </button>
      </div>

      <div>
        <h2 className="sidebar-label mb-1 px-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
          Categories
        </h2>
        {categories.isError && (
          <p className="sidebar-label px-2 text-sm text-red-600">Could not load categories.</p>
        )}
        <SortableList
          items={visibleCategories}
          onReorder={(ids) => !query && reorderCategories.mutate(ids)}
          renderItem={(category, handle) => (
            <div className="group flex items-center">
              <NavLink
                to={`/categories/${category.id}`}
                className={(state) => `${linkClass(state)} min-w-0 flex-1`}
                onClick={onNavigate}
                title={category.name}
              >
                <Folder size={16} className="shrink-0" />
                <span className="sidebar-label flex-1 truncate">{category.name}</span>
                <span className="sidebar-label text-xs text-gray-500 tabular-nums">
                  {category.progress.total ? `${category.progress.percent}%` : '–'}
                </span>
              </NavLink>
              {!query && (
                <span className="sidebar-label">
                  <DragHandle handle={handle} label={`Reorder category ${category.name}`} />
                </span>
              )}
            </div>
          )}
        />
        <button
          type="button"
          onClick={onNewCategory}
          className="mt-1 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-primary-600 hover:bg-primary-50"
        >
          <Plus size={16} className="shrink-0" />
          <span className="sidebar-label">New category</span>
        </button>
      </div>

      <div className="mt-auto space-y-1">
        <NavLink to="/archived" className={linkClass} onClick={onNavigate}>
          <Archive size={16} className="shrink-0" />
          <span className="sidebar-label">Archived</span>
        </NavLink>
        {inProject && (
          <NavLink
            to={`/projects/${inProject.params.projectId}/settings`}
            className={linkClass}
            onClick={onNavigate}
          >
            <Settings size={16} className="shrink-0" />
            <span className="sidebar-label">Settings</span>
          </NavLink>
        )}
      </div>
    </nav>
  )
}
