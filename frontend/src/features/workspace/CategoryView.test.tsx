import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders, tree } from '../../test/utils'
import { NO_FILTERS } from '../tasks/filters'
import CategoryView from './CategoryView'

// UI words are swapped vs. code names (document 1): code `phase` shows as "Section", code `section` as "Phase".
function setup() {
  renderWithProviders(
    <CategoryView
      projectId="p1"
      category={tree.categories[0]}
      filters={NO_FILTERS}
      addingTo={null}
      setAddingTo={vi.fn()}
      onOpenTask={vi.fn()}
    />,
  )
}

describe('CategoryView display terms', () => {
  it('uses "+ Section" at category level and "+ Phase" inside a section', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: '+ Section' }))
    expect(screen.getByText('New section in Learning')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: '+ Phase' }))
    expect(screen.getByText('New phase in Phase 1')).toBeInTheDocument()
  })

  it('labels the outer block menu "section" and offers "Add phase"', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: 'section actions for Phase 1' }))
    expect(screen.getByText('Add phase')).toBeInTheDocument()
  })

  it('labels the inner block "phase"', () => {
    setup()
    expect(
      screen.getByRole('button', { name: 'phase actions for Dart basics' }),
    ).toBeInTheDocument()
  })

  it('words the delete confirmation with the UI terms', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: 'section actions for Phase 1' }))
    await userEvent.click(screen.getByText('Delete'))
    expect(screen.getByText(/This deletes 1 phase/)).toBeInTheDocument()
  })
})
