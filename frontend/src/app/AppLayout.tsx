import { LogOut, Search } from 'lucide-react'
import { useState } from 'react'
import { Suspense } from 'react'
import { Outlet, useNavigate } from 'react-router'
import Skeleton from '../components/Skeleton'
import NameModal from '../components/NameModal'
import { useCreateStandalone } from '../features/categories/useStandaloneCategories'
import NewProjectModal from '../features/projects/NewProjectModal'
import { useLogout, useMe } from '../features/auth/useAuth'
import ThemeToggle from '../features/theme/ThemeToggle'
import { useServerUnreachable } from './serverStatus'
import Sidebar from './Sidebar'

/** The shared frame from document 2: top bar, sidebar, routed main area. */
export default function AppLayout() {
  const [search, setSearch] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  // Bumped each time the phone search button is pressed, so the drawer focuses its filter box.
  const [searchFocusRequest, setSearchFocusRequest] = useState(0)
  const [newProject, setNewProject] = useState(false)
  const [newCategory, setNewCategory] = useState(false)
  const createCategory = useCreateStandalone()
  const navigate = useNavigate()
  const unreachable = useServerUnreachable()

  return (
    <div className="flex h-screen flex-col bg-gray-50 text-gray-900">
      {unreachable && (
        <div role="alert" className="bg-red-600 px-4 py-2 text-center text-sm text-white">
          Can't reach the server. Changes will not be saved.
        </div>
      )}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-gray-200 bg-white px-3 sm:gap-3 sm:px-4">
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded text-gray-600 hover:bg-gray-100 md:hidden"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          ☰
        </button>
        <span className="flex items-center gap-2 text-lg font-semibold text-primary-600">
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          MyTrack
        </span>
        <input
          type="search"
          aria-label="Search projects"
          placeholder="Search projects"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="hidden w-56 rounded-md border border-gray-300 px-3 py-1 text-sm focus:border-primary-500 focus:outline-none sm:ml-6 sm:block"
        />
        {/* ml-auto pins theme + avatar to the far right (the search keeps its place by the logo). */}
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {/* Phones: search lives in the drawer; this button opens it and focuses the filter box. */}
          <button
            type="button"
            aria-label="Search projects on phone"
            onClick={() => {
              setMenuOpen(true)
              setSearchFocusRequest((count) => count + 1)
            }}
            className="flex h-11 w-11 items-center justify-center rounded text-gray-600 hover:bg-gray-100 sm:hidden"
          >
            <Search size={18} />
          </button>
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          <ProfileMenu />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* lg: full 240px sidebar; md: icons only; phones: a drawer opened by the menu button. */}
        <aside
          className={`${menuOpen ? 'fixed inset-y-0 left-0 z-40 w-60 shadow-xl' : 'hidden'} sidebar-collapsed border-r border-gray-200 bg-white md:static md:block md:w-16 md:shadow-none lg:w-60`}
        >
          <Sidebar
            search={search}
            onSearchChange={setSearch}
            searchFocusRequest={searchFocusRequest}
            onNewProject={() => setNewProject(true)}
            onNewCategory={() => setNewCategory(true)}
            onNavigate={() => setMenuOpen(false)}
          />
        </aside>
        {menuOpen && (
          <div
            className="fixed inset-0 z-30 bg-gray-900/30 md:hidden"
            aria-hidden="true"
            onClick={() => setMenuOpen(false)}
          />
        )}
        <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <Suspense fallback={<Skeleton rows={6} />}>
            <Outlet
              context={
                {
                  openNewProject: () => setNewProject(true),
                  openNewCategory: () => setNewCategory(true),
                } satisfies LayoutContext
              }
            />
          </Suspense>
        </main>
      </div>
      {newProject && <NewProjectModal onClose={() => setNewProject(false)} />}
      {newCategory && (
        <NameModal
          title="New category"
          maxLength={80}
          onSubmit={async (name) => {
            const created = await createCategory.mutateAsync(name)
            navigate(`/categories/${created.id}`)
          }}
          onClose={() => setNewCategory(false)}
        />
      )}
    </div>
  )
}

export interface LayoutContext {
  openNewProject: () => void
  openNewCategory: () => void
}

function ProfileMenu() {
  const me = useMe()
  const logout = useLogout()
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700 sm:h-8 sm:w-8"
        title={me.data?.email}
      >
        {me.data?.email.charAt(0).toUpperCase() ?? '?'}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-56 rounded-md border border-gray-200 bg-white py-1 shadow-lg"
        >
          <p className="truncate px-3 py-2 text-xs text-gray-500">{me.data?.email}</p>
          {/* Phones: the top bar has no room for the theme selector. */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 sm:hidden">
            <span className="text-sm text-gray-700">Theme</span>
            <ThemeToggle />
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => logout.mutate()}
            className="block w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 max-md:py-3"
          >
            <span className="flex items-center gap-2">
              <LogOut size={16} />
              Log out
            </span>
          </button>
        </div>
      )}
    </div>
  )
}
