import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockFetch, renderWithProviders } from '../test/utils'
import AppLayout from './AppLayout'

const project = (id: string, name: string) => ({
  id,
  name,
  description: null,
  color: null,
  status: 'active',
  position: 0,
  created_at: '',
  updated_at: '',
  progress: { done: 0, total: 0, percent: 0 },
})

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
    'GET /projects?status=active': () => ({
      json: [project('p1', 'VSP Phone'), project('p2', 'Billing')],
    }),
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

  it('hides the search box and theme selector from the bar on phones', () => {
    setup()
    expect(screen.getByLabelText('Search projects')).toHaveClass('hidden', 'sm:block')
    expect(screen.getByLabelText('Theme').parentElement).toHaveClass('hidden', 'sm:block')
  })

  it('has 44px menu and avatar buttons on phones', async () => {
    setup()
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveClass('h-11', 'w-11')
    expect(await screen.findByRole('button', { name: 'O' })).toHaveClass('h-11', 'w-11', 'sm:h-8')
  })

  it('moves the theme selector into the profile menu on phones', async () => {
    setup()
    await userEvent.click(await screen.findByRole('button', { name: 'O' }))
    expect(within(screen.getByRole('menu')).getByLabelText('Theme')).toBeInTheDocument()
  })

  it('the phone search button opens the drawer and focuses its filter box', async () => {
    setup()
    const drawer = screen.getByRole('complementary')
    expect(drawer).not.toHaveClass('fixed')
    await userEvent.click(screen.getByRole('button', { name: 'Search projects on phone' }))
    expect(drawer).toHaveClass('fixed')
    expect(screen.getByLabelText('Filter projects')).toHaveFocus()
  })

  it('filters the project list from the drawer box', async () => {
    setup()
    await screen.findByText('Billing')
    await userEvent.type(screen.getByLabelText('Filter projects'), 'bill')
    expect(screen.queryByText('VSP Phone')).not.toBeInTheDocument()
    expect(screen.getByText('Billing')).toBeInTheDocument()
  })
})
