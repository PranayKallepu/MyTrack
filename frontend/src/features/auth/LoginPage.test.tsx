import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch, renderWithProviders } from '../../test/utils'
import LoginPage from './LoginPage'

afterEach(() => vi.unstubAllGlobals())

function renderLogin(loginStatus: number) {
  const { fetchMock } = mockFetch({
    'GET /auth/me': () => ({
      status: 401,
      json: { error: { code: 'not_authenticated', message: 'Please log in.', details: [] } },
    }),
    'POST /auth/login': () =>
      loginStatus === 200
        ? { json: { id: 'u1', email: 'me@example.com' } }
        : {
            status: 401,
            json: {
              error: {
                code: 'invalid_credentials',
                message: 'Wrong email or password.',
                details: [],
              },
            },
          },
  })
  vi.stubGlobal('fetch', vi.fn(fetchMock))
  renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<p>Dashboard home</p>} />
    </Routes>,
    { route: '/login' },
  )
}

describe('LoginPage', () => {
  it('signs in and goes to the dashboard', async () => {
    renderLogin(200)
    await userEvent.type(screen.getByLabelText('Email'), 'me@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('Dashboard home')).toBeInTheDocument()
  })

  it('shows the server message for a wrong password', async () => {
    renderLogin(401)
    await userEvent.type(screen.getByLabelText('Email'), 'me@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password.')
  })
})
