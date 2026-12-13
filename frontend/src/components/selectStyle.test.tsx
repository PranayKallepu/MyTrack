import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ThemeToggle from '../features/theme/ThemeToggle'
import Dropdown from './Dropdown'
import PriorityChip from './PriorityChip'
import StatusChip from './StatusChip'

describe('shared select style', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    )
  })
  afterEach(() => vi.unstubAllGlobals())

  it('gives every select the same padding, size and 44px phone height', () => {
    render(
      <>
        <StatusChip value="todo" onChange={vi.fn()} />
        <PriorityChip value="high" onChange={vi.fn()} />
        <Dropdown
          label="Plain"
          value="a"
          options={[{ value: 'a', label: 'A' }]}
          onChange={vi.fn()}
        />
        <ThemeToggle />
      </>,
    )
    for (const name of ['Status', 'Priority', 'Plain', 'Theme']) {
      expect(screen.getByLabelText(name)).toHaveClass(
        'px-3',
        'py-1.5',
        'pr-8',
        'text-sm',
        'rounded-md',
        'max-md:min-h-11',
      )
    }
  })
})
