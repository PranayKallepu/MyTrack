import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { todayIso } from '../../components/dates'
import { task } from '../../test/utils'
import TaskRow from './TaskRow'

const offsetDate = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return todayIso(date)
}

describe('TaskRow', () => {
  it('ticking the checkbox marks the task done', async () => {
    const onChange = vi.fn()
    render(<TaskRow task={task} onOpen={vi.fn()} onChange={onChange} />)
    await userEvent.click(screen.getByRole('checkbox'))
    expect(onChange).toHaveBeenCalledWith('t1', { status: 'done' })
  })

  it('unticking a done task sets it back to To do', async () => {
    const onChange = vi.fn()
    render(<TaskRow task={{ ...task, status: 'done' }} onOpen={vi.fn()} onChange={onChange} />)
    expect(screen.getByRole('checkbox')).toBeChecked()
    await userEvent.click(screen.getByRole('checkbox'))
    expect(onChange).toHaveBeenCalledWith('t1', { status: 'todo' })
  })

  it('clicking the title opens the task', async () => {
    const onOpen = vi.fn()
    render(<TaskRow task={task} onOpen={onOpen} onChange={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Async and Future' }))
    expect(onOpen).toHaveBeenCalledWith('t1')
  })

  it('status and priority chips change without opening the panel', async () => {
    const onChange = vi.fn()
    render(<TaskRow task={task} onOpen={vi.fn()} onChange={onChange} />)
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'blocked')
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'low')
    expect(onChange).toHaveBeenCalledWith('t1', { status: 'blocked' })
    expect(onChange).toHaveBeenCalledWith('t1', { priority: 'low' })
  })

  it('colours overdue dates red and near dates amber, but not when done', () => {
    const { rerender } = render(
      <TaskRow task={{ ...task, dueDate: offsetDate(-1) }} onOpen={vi.fn()} onChange={vi.fn()} />,
    )
    expect(screen.getByTitle('Overdue')).toHaveClass('text-red-600')
    rerender(
      <TaskRow task={{ ...task, dueDate: offsetDate(2) }} onOpen={vi.fn()} onChange={vi.fn()} />,
    )
    expect(screen.getByTitle('Due soon')).toHaveClass('text-amber-600')
    rerender(
      <TaskRow
        task={{ ...task, status: 'done', dueDate: offsetDate(-1) }}
        onOpen={vi.fn()}
        onChange={vi.fn()}
      />,
    )
    expect(screen.queryByTitle('Overdue')).not.toBeInTheDocument()
  })
})

// jsdom has no layout, so these check the classes that give phones 44px tap targets.
describe('TaskRow tap targets below md', () => {
  const handle = { 'data-handle': 'x' } as unknown as Parameters<typeof TaskRow>[0]['handle']

  it('gives the checkbox a 44px label area', () => {
    render(<TaskRow task={task} onOpen={vi.fn()} onChange={vi.fn()} />)
    expect(screen.getByRole('checkbox').closest('label')).toHaveClass('max-md:h-11', 'max-md:w-11')
  })

  it('makes the status and priority selects 44px tall', () => {
    render(<TaskRow task={task} onOpen={vi.fn()} onChange={vi.fn()} />)
    expect(screen.getByLabelText('Status')).toHaveClass('max-md:min-h-11')
    expect(screen.getByLabelText('Priority')).toHaveClass('max-md:min-h-11')
  })

  it('keeps the drag handle visible and 44px tall on phones', () => {
    render(<TaskRow task={task} onOpen={vi.fn()} onChange={vi.fn()} handle={handle} />)
    expect(screen.getByLabelText(`Reorder ${task.title}`)).toHaveClass(
      'max-md:h-11',
      'max-md:opacity-100',
    )
  })
})

describe('TaskRow drag handle icon', () => {
  it('draws the grip as an SVG, not a glyph character', () => {
    const handle = { 'data-handle': 'x' } as unknown as Parameters<typeof TaskRow>[0]['handle']
    render(<TaskRow task={task} onOpen={vi.fn()} onChange={vi.fn()} handle={handle} />)
    const grip = screen.getByLabelText(`Reorder ${task.title}`)
    expect(grip.querySelector('svg')).not.toBeNull()
    expect(grip).not.toHaveTextContent('⠿')
  })
})
