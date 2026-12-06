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
