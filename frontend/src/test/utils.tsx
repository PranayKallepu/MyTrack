import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router'
import type { ProjectTree, Task } from '../api/types'

export function renderWithProviders(ui: ReactElement, { route = '/' } = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return {
    client,
    ...render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </QueryClientProvider>,
    ),
  }
}

/** Builds a fetch mock that answers by "METHOD /path" with snake_case JSON bodies. */
export function mockFetch(
  routes: Record<string, (body: unknown) => { status?: number; json?: unknown }>,
) {
  const calls: { method: string; path: string; body: unknown }[] = []
  const fetchMock = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input).replace('/api/v1', '')
    const method = init?.method ?? 'GET'
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    calls.push({ method, path: url, body })
    const handler = routes[`${method} ${url}`]
    if (!handler)
      return new Response(
        JSON.stringify({ error: { code: 'not_found', message: 'Not found.', details: [] } }),
        { status: 404 },
      )
    const { status = 200, json } = handler(body)
    return new Response(status === 204 ? null : JSON.stringify(json), { status })
  }
  return { fetchMock, calls }
}

export const task: Task = {
  id: 't1',
  categoryId: 'c1',
  sectionId: 's1',
  title: 'Async and Future',
  status: 'in_progress',
  priority: 'high',
  dueDate: '2026-12-10',
  completedAt: null,
  position: 0,
  description: 'Know what done means',
  notes: '- Future is like a JS Promise',
  createdAt: '2026-12-01T06:00:00Z',
  updatedAt: '2026-12-05T06:00:00Z',
}

export const taskJson = {
  id: 't1',
  category_id: 'c1',
  section_id: 's1',
  title: 'Async and Future',
  status: 'in_progress',
  priority: 'high',
  due_date: '2026-12-10',
  completed_at: null,
  position: 0,
  description: 'Know what done means',
  notes: '- Future is like a JS Promise',
  created_at: '2026-12-01T06:00:00Z',
  updated_at: '2026-12-05T06:00:00Z',
}

const empty = { done: 0, total: 0, percent: 0 }

export const tree: ProjectTree = {
  id: 'p1',
  name: 'VSP Phone',
  description: null,
  color: '#6366F1',
  status: 'active',
  position: 0,
  createdAt: '2026-12-01T06:00:00Z',
  updatedAt: '2026-12-01T06:00:00Z',
  progress: empty,
  categories: [
    {
      id: 'c1',
      name: 'Learning',
      position: 0,
      progress: empty,
      tasks: [],
      phases: [
        {
          id: 'ph1',
          name: 'Phase 1',
          position: 0,
          progress: empty,
          sections: [{ id: 's1', name: 'Dart basics', position: 0, progress: empty, tasks: [] }],
        },
      ],
    },
    { id: 'c2', name: 'Work', position: 1, progress: empty, tasks: [], phases: [] },
  ],
}
