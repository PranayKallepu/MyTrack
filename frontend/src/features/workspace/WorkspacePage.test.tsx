import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch, renderWithProviders, tree } from '../../test/utils'
import WorkspacePage from './WorkspacePage'

afterEach(() => vi.unstubAllGlobals())

async function setup() {
  const { fetchMock } = mockFetch({
    'GET /projects/p1/tree': () => ({ json: JSON.parse(JSON.stringify(tree)) }),
  })
  vi.stubGlobal('fetch', vi.fn(fetchMock))
  renderWithProviders(
    <Routes>
      <Route path="projects/:projectId" element={<WorkspacePage />} />
    </Routes>,
    { route: '/projects/p1' },
  )
  await screen.findByRole('heading', { level: 1, name: 'VSP Phone' })
}

// jsdom has no layout engine; these check the structure that stops the page scrolling sideways.
describe('WorkspacePage on phones', () => {
  it('scrolls only the tabs, with + Category pinned outside the scroller', async () => {
    await setup()
    const scroller = screen.getByRole('tab', { name: /Learning/ }).closest('.overflow-x-auto')
    expect(scroller).not.toBeNull()
    expect(scroller).toHaveClass('min-w-0', 'flex-1')
    const add = screen.getByRole('button', { name: '+ Category' })
    expect(add.closest('.overflow-x-auto')).toBeNull()
    expect(add).toHaveClass('shrink-0')
  })

  it('lets the Overall bar and the Settings link wrap', async () => {
    await setup()
    const settings = screen.getByRole('link', { name: 'Settings' })
    expect(settings.parentElement).toHaveClass('flex-wrap')
    expect(settings).toHaveClass('max-md:min-h-11')
  })

  it('makes tabs and + Category 44px tall below md', async () => {
    await setup()
    expect(screen.getByRole('tab', { name: /Learning/ })).toHaveClass('max-md:py-3')
    expect(screen.getByRole('button', { name: '+ Category' })).toHaveClass('max-md:py-3')
  })
})
