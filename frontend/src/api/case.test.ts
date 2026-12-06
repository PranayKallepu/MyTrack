import { describe, expect, it } from 'vitest'
import { keysToCamel, keysToSnake } from './case'

describe('key conversion', () => {
  it('converts nested keys but not values', () => {
    expect(
      keysToCamel({ due_date: 'x', status: 'in_progress', tasks: [{ section_id: null }] }),
    ).toEqual({ dueDate: 'x', status: 'in_progress', tasks: [{ sectionId: null }] })
  })

  it('round-trips request bodies', () => {
    expect(keysToSnake({ categoryId: 'a', sectionId: null, ids: ['1'] })).toEqual({
      category_id: 'a',
      section_id: null,
      ids: ['1'],
    })
  })
})
