import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockFetch, renderWithProviders } from '../test/utils'
import AppLayout from './AppLayout'

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  )
  const { fetchMock } = mockFetch({
    'GET /auth/me': () => ({ json: { id: 'u1', email: 'owner@example.com' } }),
    'GET /projects?status=active': () => ({ json: [] }),
    'GET /categories': () => ({ json: [] }),
  })
  vi.stubGlobal('fetch', vi.fn(fetchMock))
})
afterEach(() => vi.unstubAllGlobals())

function setup() {
  renderWithProviders(
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<p>Page</p>} />
      </Route>
    </Routes>,
  )
}

describe('AppLayout header', () => {
  // jsdom has no layout engine, so this checks the structure that pins the avatar right:
  // theme selector then avatar, together in a container with ml-auto.
  it('puts the theme selector and the avatar in the right-aligned group, avatar last', async () => {
    setup()
    const avatar = await screen.findByRole('button', { name: 'O' })
    const theme = screen.getByLabelText('Theme')
    const group = avatar.parentElement?.parentElement
    expect(group).toHaveClass('ml-auto')
    expect(group).toContainElement(theme)
    expect(group?.lastElementChild).toBe(avatar.parentElement)
    expect(theme.compareDocumentPosition(avatar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('keeps the search box out of the right-aligned group', () => {
    setup()
    const search = screen.getByLabelText('Search projects')
    expect(search).not.toHaveClass('ml-auto')
    expect(search.parentElement).not.toHaveClass('ml-auto')
  })

  it('opens the profile menu with the email and Log out', async () => {
    setup()
    await userEvent.click(await screen.findByRole('button', { name: 'O' }))
    const menu = screen.getByRole('menu')
    expect(menu).toHaveClass('right-0')
    expect(menu).toHaveTextContent('owner@example.com')
    expect(screen.getByRole('menuitem', { name: 'Log out' })).toBeInTheDocument()
  })
})
