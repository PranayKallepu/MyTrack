import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch, renderWithProviders } from '../../test/utils'
import CategoryPage from './CategoryPage'

afterEach(() => vi.unstubAllGlobals())

const progress = { done: 1, total: 2, percent: 50 }
const tree = {
  id: 'c9',
  project_id: null,
  name: 'Notes',
  position: 0,
  progress,
  tasks: [],
  phases: [
    {
      id: 'ph1',
      name: 'Stage 1',
      position: 0,
      progress,
      sections: [{ id: 's1', name: 'Part A', position: 0, progress, tasks: [] }],
    },
  ],
}

function setup(extra: Record<string, () => { status?: number; json?: unknown }> = {}) {
  const { fetchMock, calls } = mockFetch({
    'GET /categories/c9/tree': () => ({ json: tree }),
    'GET /projects?status=active': () => ({ json: [] }),
    ...extra,
  })
  vi.stubGlobal('fetch', vi.fn(fetchMock))
  renderWithProviders(
    <Routes>
      <Route path="categories/:categoryId" element={<CategoryPage />} />
      <Route path="/" element={<p>Dashboard home</p>} />
    </Routes>,
    { route: '/categories/c9' },
  )
  return { calls }
}

describe('CategoryPage (standalone category)', () => {
  it('shows the category with its sections, phases and progress', async () => {
    setup()
    expect(await screen.findByText('Standalone category')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Notes' })).toBeInTheDocument()
    expect(screen.getByText('Stage 1')).toBeInTheDocument()
    expect(screen.getByText('Part A')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '+ Section' })).toBeInTheDocument()
  })

  it('offers Move to project… from the menu', async () => {
    setup()
    await userEvent.click(await screen.findByRole('button', { name: 'category actions for Notes' }))
    await userEvent.click(screen.getByText('Move to project…'))
    expect(screen.getByText('Move Notes')).toBeInTheDocument()
  })

  it('deletes after confirmation and returns to the dashboard', async () => {
    const { calls } = setup({ 'DELETE /categories/c9': () => ({ status: 204 }) })
    await userEvent.click(await screen.findByRole('button', { name: 'category actions for Notes' }))
    await userEvent.click(screen.getByText('Delete'))
    expect(screen.getByText(/This deletes 1 section, 1 phase and 2 tasks/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('Dashboard home')).toBeInTheDocument()
    expect(calls.some((c) => c.method === 'DELETE' && c.path === '/categories/c9')).toBe(true)
  })

  it('shows "no longer exists" for a missing category', async () => {
    const { fetchMock } = mockFetch({
      'GET /categories/c9/tree': () => ({
        status: 404,
        json: {
          error: { code: 'not_found', message: 'This category no longer exists.', details: [] },
        },
      }),
    })
    vi.stubGlobal('fetch', vi.fn(fetchMock))
    renderWithProviders(
      <Routes>
        <Route path="categories/:categoryId" element={<CategoryPage />} />
      </Routes>,
      { route: '/categories/c9' },
    )
    expect(await screen.findByText(/no longer exists/)).toBeInTheDocument()
  })
})
