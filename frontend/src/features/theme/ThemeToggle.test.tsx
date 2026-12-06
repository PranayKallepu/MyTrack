import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ThemeToggle from './ThemeToggle'
import { THEME_STORAGE_KEY, applyTheme, getPreference } from './theme'

function mockSystemDark(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation(() => ({
      matches,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  )
}

const isDark = () => document.documentElement.classList.contains('dark')

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    mockSystemDark(false)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('defaults to system when nothing is stored or the value is invalid', () => {
    expect(getPreference()).toBe('system')
    localStorage.setItem(THEME_STORAGE_KEY, 'purple')
    expect(getPreference()).toBe('system')
  })

  it('system follows the OS preference', () => {
    mockSystemDark(true)
    applyTheme('system')
    expect(isDark()).toBe(true)
    mockSystemDark(false)
    applyTheme('system')
    expect(isDark()).toBe(false)
  })

  it('choosing Dark adds the class and persists the choice', async () => {
    render(<ThemeToggle />)
    await userEvent.selectOptions(screen.getByLabelText('Theme'), 'dark')
    expect(isDark()).toBe(true)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
  })

  it('choosing Light overrides a dark OS and removes the class', async () => {
    mockSystemDark(true)
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    render(<ThemeToggle />)
    expect(screen.getByLabelText('Theme')).toHaveValue('dark')
    await userEvent.selectOptions(screen.getByLabelText('Theme'), 'light')
    expect(isDark()).toBe(false)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
  })
})
