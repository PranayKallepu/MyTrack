import { describe, expect, it } from 'vitest'
import { applyFilters, NO_FILTERS } from '../features/tasks/filters'
import { describeCounts } from './counts'
import { dueState, shortDate } from './dates'
import { task } from '../test/utils'

describe('dueState', () => {
  const today = '2026-12-06'
  it('flags overdue, due within 2 days, and nothing for done tasks', () => {
    expect(dueState('2026-12-05', false, today)).toBe('overdue')
    expect(dueState('2026-12-06', false, today)).toBe('soon')
    expect(dueState('2026-12-08', false, today)).toBe('soon')
    expect(dueState('2026-12-09', false, today)).toBe('normal')
    expect(dueState('2026-12-01', true, today)).toBe('normal')
    expect(dueState(null, false, today)).toBe('normal')
  })

  it('formats short dates', () => {
    expect(shortDate('2026-12-08')).toBe('Dec 08')
  })
})

describe('describeCounts', () => {
  it('lists only non-zero parts', () => {
    expect(describeCounts({ phases: 2, sections: 5, tasks: 34 })).toBe(
      '2 phases, 5 sections and 34 tasks',
    )
    expect(describeCounts({ tasks: 1 })).toBe('1 task')
    expect(describeCounts({ tasks: 0 })).toBe('nothing else')
  })
})

describe('applyFilters', () => {
  const tasks = [task, { ...task, id: 't2', status: 'done' as const, priority: 'low' as const }]
  it('hides rows but never changes the source list', () => {
    expect(applyFilters(tasks, NO_FILTERS)).toHaveLength(2)
    expect(applyFilters(tasks, { ...NO_FILTERS, hideDone: true }).map((t) => t.id)).toEqual(['t1'])
    expect(applyFilters(tasks, { ...NO_FILTERS, priority: 'low' }).map((t) => t.id)).toEqual(['t2'])
    expect(applyFilters(tasks, { ...NO_FILTERS, status: 'blocked' })).toEqual([])
    expect(tasks).toHaveLength(2)
  })
})
