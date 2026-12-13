import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Outlet, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch, renderWithProviders } from '../../test/utils'
import DashboardPage from './DashboardPage'

afterEach(() => vi.unstubAllGlobals())

const empty = { done: 0, total: 0, percent: 0 }
const standalone = {
  id: 'c9',
  project_id: null,
  name: 'Notes',
  position: 0,
  created_at: '',
  updated_at: '',
  progress: { done: 3, total: 10, percent: 30 },
}
const project = {
  id: 'p1',
  name: 'VSP Phone',
  description: null,
  color: '#6366F1',
  status: 'active',
  position: 0,
  created_at: '',
  updated_at: '',
  progress: empty,
}

function setup(dashboard: object) {
  const { fetchMock } = mockFetch({
    'GET /dashboard?due_within_days=7': () => ({
      json: {
        today: '2026-12-13',
        projects: [],
        standalone_categories: [],
        overdue: [],
        due_soon: [],
        ...dashboard,
      },
    }),
  })
  vi.stubGlobal('fetch', vi.fn(fetchMock))
  const openNewCategory = vi.fn()
  renderWithProviders(
    <Routes>
      <Route element={<Outlet context={{ openNewProject: vi.fn(), openNewCategory }} />}>
        <Route index element={<DashboardPage />} />
      </Route>
    </Routes>,
  )
  return { openNewCategory }
}

describe('DashboardPage standalone categories', () => {
  it('shows standalone categories apart from project cards', async () => {
    setup({ projects: [project], standalone_categories: [standalone] })
    const card = await screen.findByRole('link', { name: /Notes/ })
    expect(card).toHaveAttribute('href', '/categories/c9')
    expect(card).toHaveTextContent('Category')
    expect(screen.getByRole('link', { name: /VSP Phone/ })).toHaveAttribute('href', '/projects/p1')
  })

  it('shows an empty line with a create action when there are none', async () => {
    const { openNewCategory } = setup({})
    expect(await screen.findByText(/No standalone categories yet/)).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: '+ New category' })[1])
    expect(openNewCategory).toHaveBeenCalled()
  })

  it('+ New category in the header opens the create flow', async () => {
    const { openNewCategory } = setup({ standalone_categories: [standalone] })
    await userEvent.click(await screen.findByRole('button', { name: '+ New category' }))
    expect(openNewCategory).toHaveBeenCalledTimes(1)
  })

  it('links standalone tasks to the category page', async () => {
    const task = {
      id: 't1',
      title: 'Late one',
      status: 'todo',
      priority: 'medium',
      due_date: '2026-12-01',
      project_id: null,
      project_name: null,
      project_color: null,
      category_id: 'c9',
      category_name: 'Notes',
      section_id: null,
    }
    setup({ standalone_categories: [standalone], overdue: [task] })
    const link = await screen.findByRole('link', { name: /Late one/ })
    expect(link).toHaveAttribute('href', '/categories/c9?task=t1')
    expect(link).toHaveTextContent('Standalone › Notes')
  })
})

describe('DashboardPage with an older backend', () => {
  it('still renders when the response has no standalone_categories field', async () => {
    const { fetchMock } = mockFetch({
      'GET /dashboard?due_within_days=7': () => ({
        json: { today: '2026-12-13', projects: [], overdue: [], due_soon: [] },
      }),
    })
    vi.stubGlobal('fetch', vi.fn(fetchMock))
    renderWithProviders(
      <Routes>
        <Route element={<Outlet context={{ openNewProject: vi.fn(), openNewCategory: vi.fn() }} />}>
          <Route index element={<DashboardPage />} />
        </Route>
      </Routes>,
    )
    expect(await screen.findByText(/No standalone categories yet/)).toBeInTheDocument()
  })
})
