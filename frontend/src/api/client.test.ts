import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, NetworkError, request } from './client'

afterEach(() => vi.unstubAllGlobals())

describe('request', () => {
  it('turns the shared error shape into an ApiError', async () => {
    const body = { error: { code: 'category_name_taken', message: 'Taken', details: [] } }
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify(body), { status: 409 })),
    )
    const error = await request('POST', '/x', {}).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, code: 'category_name_taken', message: 'Taken' })
  })

  it('reports an unreachable server as a NetworkError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))),
    )
    await expect(request('GET', '/x')).rejects.toBeInstanceOf(NetworkError)
  })

  it('returns undefined for 204', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 204 })),
    )
    await expect(request('DELETE', '/x')).resolves.toBeUndefined()
  })
})
