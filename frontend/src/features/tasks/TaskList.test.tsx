import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { task } from '../../test/utils'
import { NO_FILTERS } from './filters'
import TaskList from './TaskList'

function Harness({ onCreate }: { onCreate: (title: string) => Promise<unknown> }) {
  const [adding, setAdding] = useState(false)
  return (
    <TaskList
      tasks={[]}
      parent={{ categoryId: 'c1', sectionId: null }}
      filters={NO_FILTERS}
      adding={adding}
      onStartAdding={() => setAdding(true)}
      onStopAdding={() => setAdding(false)}
      onCreate={(_, title) => onCreate(title)}
      onOpen={vi.fn()}
      onChange={vi.fn()}
      onReorder={vi.fn()}
    />
  )
}

describe('TaskList', () => {
  it('shows the empty state hint', () => {
    render(<Harness onCreate={vi.fn()} />)
    expect(screen.getByText('No tasks yet. Press N to add one.')).toBeInTheDocument()
  })

  it('Enter saves and keeps the cursor in a fresh row (flow F2)', async () => {
    const onCreate = vi.fn(async () => undefined)
    render(<Harness onCreate={onCreate} />)
    await userEvent.click(screen.getByRole('button', { name: '+ Task' }))
    const input = screen.getByLabelText('New task title')
    await userEvent.type(input, 'Read docs{Enter}')
    expect(onCreate).toHaveBeenCalledWith('Read docs')
    expect(screen.getByLabelText('New task title')).toHaveValue('')
    expect(screen.getByLabelText('New task title')).toHaveFocus()
    await userEvent.type(screen.getByLabelText('New task title'), 'Second{Enter}')
    expect(onCreate).toHaveBeenLastCalledWith('Second')
  })

  it('a failed save keeps the title and shows a retry label', async () => {
    const onCreate = vi.fn(async () => Promise.reject(new Error('Server error')))
    render(<Harness onCreate={onCreate} />)
    await userEvent.click(screen.getByRole('button', { name: '+ Task' }))
    await userEvent.type(screen.getByLabelText('New task title'), 'Keep me{Enter}')
    expect(screen.getByLabelText('New task title')).toHaveValue('Keep me')
    expect(screen.getByText(/Not saved, retry/)).toBeInTheDocument()
  })

  it('Escape closes the add row', async () => {
    render(<Harness onCreate={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: '+ Task' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByLabelText('New task title')).not.toBeInTheDocument()
  })

  it('says when filters hide every task', () => {
    render(
      <TaskList
        tasks={[task]}
        parent={{ categoryId: 'c1', sectionId: null }}
        filters={{ ...NO_FILTERS, status: 'done' }}
        adding={false}
        onStartAdding={vi.fn()}
        onStopAdding={vi.fn()}
        onCreate={vi.fn()}
        onOpen={vi.fn()}
        onChange={vi.fn()}
        onReorder={vi.fn()}
      />,
    )
    expect(screen.getByText('No tasks match the filters.')).toBeInTheDocument()
  })
})

describe('TaskList icons', () => {
  it('the + Task button has a decorative icon and keeps its accessible name', () => {
    render(<Harness onCreate={vi.fn()} />)
    const button = screen.getByRole('button', { name: '+ Task' })
    const icon = button.querySelector('svg')
    expect(icon).not.toBeNull()
    expect(icon).toHaveAttribute('aria-hidden', 'true')
  })
})
