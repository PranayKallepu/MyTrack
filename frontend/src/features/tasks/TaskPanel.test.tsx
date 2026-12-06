import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch, renderWithProviders, taskJson, tree } from '../../test/utils'
import TaskPanel from './TaskPanel'

const progressJson = {
  section: { id: 's1', done: 1, total: 1, percent: 100 },
  phase: { id: 'ph1', done: 1, total: 1, percent: 100 },
  category: { id: 'c1', done: 1, total: 1, percent: 100 },
  project: { id: 'p1', done: 1, total: 1, percent: 100 },
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function setup(patchStatus = 200) {
  const { fetchMock, calls } = mockFetch({
    'GET /tasks/t1': () => ({ json: taskJson }),
    'PATCH /tasks/t1': (body) =>
      patchStatus === 200
        ? { json: { task: { ...taskJson, ...(body as object) }, progress: progressJson } }
        : { status: patchStatus, json: { error: { code: 'x', message: 'Failed', details: [] } } },
  })
  vi.stubGlobal('fetch', vi.fn(fetchMock))
  const onClose = vi.fn()
  renderWithProviders(<TaskPanel taskId="t1" tree={tree} onClose={onClose} />)
  return { calls, onClose }
}

describe('TaskPanel', () => {
  it('shows the task fields and its place in the hierarchy', async () => {
    setup()
    expect(await screen.findByDisplayValue('Async and Future')).toBeInTheDocument()
    expect(screen.getByText('Learning › Phase 1 › Dart basics')).toBeInTheDocument()
    expect(screen.getByLabelText('Status')).toHaveValue('in_progress')
    expect(screen.getByLabelText('Priority')).toHaveValue('high')
    expect(screen.getByLabelText('Due date')).toHaveValue('2026-12-10')
    // Notes start in preview, rendered as Markdown.
    expect(screen.getByRole('listitem')).toHaveTextContent('Future is like a JS Promise')
  })

  it('saves a changed status right away and confirms with "Saved"', async () => {
    const { calls } = setup()
    await screen.findByDisplayValue('Async and Future')
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'done')
    await waitFor(() => expect(screen.getByText('Saved')).toBeInTheDocument())
    expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ status: 'done' })
  })

  it('autosaves the description about 600 ms after typing stops', async () => {
    const { calls } = setup()
    await screen.findByDisplayValue('Async and Future')
    vi.useFakeTimers({ shouldAdvanceTime: true })
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'New text' } })
    act(() => vi.advanceTimersByTime(300))
    expect(calls.some((c) => c.method === 'PATCH')).toBe(false)
    act(() => vi.advanceTimersByTime(400))
    await waitFor(() =>
      expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ description: 'New text' }),
    )
  })

  it('keeps the text and offers a retry when saving fails', async () => {
    setup(500)
    await screen.findByDisplayValue('Async and Future')
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Keep me' } })
    expect(await screen.findByText('Not saved, retry', {}, { timeout: 2000 })).toBeInTheDocument()
    expect(screen.getByLabelText('Description')).toHaveValue('Keep me')
  })

  it('does not save a blank title', async () => {
    const { calls } = setup()
    const title = await screen.findByDisplayValue('Async and Future')
    fireEvent.change(title, { target: { value: '   ' } })
    expect(screen.getByText('Title is required.')).toBeInTheDocument()
    await new Promise((resolve) => setTimeout(resolve, 700))
    expect(calls.some((c) => c.method === 'PATCH')).toBe(false)
  })

  it('renders raw HTML in notes as text, never as HTML', async () => {
    const { fetchMock } = mockFetch({
      'GET /tasks/t1': () => ({ json: { ...taskJson, notes: '<img src=x onerror=alert(1)> hi' } }),
    })
    vi.stubGlobal('fetch', vi.fn(fetchMock))
    const { container } = renderWithProviders(
      <TaskPanel taskId="t1" tree={tree} onClose={vi.fn()} />,
    )
    await screen.findByDisplayValue('Async and Future')
    expect(container.querySelector('img')).toBeNull()
  })

  it('Esc closes the panel', async () => {
    const { onClose } = setup()
    await screen.findByDisplayValue('Async and Future')
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })
})
