import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch, renderWithProviders } from '../../test/utils'
import MoveCategoryModal from './MoveCategoryModal'

afterEach(() => vi.unstubAllGlobals())

const project = {
  id: 'p1',
  name: 'VSP Phone',
  description: null,
  color: null,
  status: 'active',
  position: 0,
  created_at: '',
  updated_at: '',
  progress: { done: 0, total: 0, percent: 0 },
}

function setup(currentProjectId: string | null, onMove = vi.fn(async () => undefined)) {
  const { fetchMock } = mockFetch({ 'GET /projects?status=active': () => ({ json: [project] }) })
  vi.stubGlobal('fetch', vi.fn(fetchMock))
  const onClose = vi.fn()
  renderWithProviders(
    <MoveCategoryModal
      categoryName="Notes"
      currentProjectId={currentProjectId}
      onMove={onMove}
      onClose={onClose}
    />,
  )
  return { onMove, onClose }
}

describe('MoveCategoryModal', () => {
  it('moves a standalone category into a project', async () => {
    const { onMove, onClose } = setup(null)
    const move = screen.getByRole('button', { name: 'Move' })
    expect(move).toBeDisabled()
    await screen.findByRole('option', { name: 'VSP Phone' })
    await userEvent.selectOptions(screen.getByLabelText('Project'), 'p1')
    await userEvent.click(move)
    expect(onMove).toHaveBeenCalledWith('p1')
    expect(onClose).toHaveBeenCalled()
  })

  it('moves a project category out of its project', async () => {
    const { onMove } = setup('p1')
    await screen.findByRole('option', { name: 'VSP Phone' })
    await userEvent.selectOptions(screen.getByLabelText('Project'), '')
    await userEvent.click(screen.getByRole('button', { name: 'Move' }))
    expect(onMove).toHaveBeenCalledWith(null)
  })

  it('shows the server message and stays open when the move fails', async () => {
    const onMove = vi.fn(async () =>
      Promise.reject(new Error('A category called "Notes" already exists in this project.')),
    )
    const { onClose } = setup(null, onMove)
    await screen.findByRole('option', { name: 'VSP Phone' })
    await userEvent.selectOptions(screen.getByLabelText('Project'), 'p1')
    await userEvent.click(screen.getByRole('button', { name: 'Move' }))
    expect(await screen.findByText(/already exists in this project/)).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })
})
