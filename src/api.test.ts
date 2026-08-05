import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearApiCache, getRecipes } from './api'

describe('recipe request composition', () => {
  afterEach(() => { clearApiCache(); vi.unstubAllGlobals() })

  it('composes search, pagination, and sorting in one valid query string', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ recipes: [], total: 0, skip: 12, limit: 12 }) })
    vi.stubGlobal('fetch', fetchMock)
    await getRecipes({ page: 2, query: 'pizza', tag: '', sort: 'rating' })
    const requested = new URL(fetchMock.mock.calls[0][0] as string)
    expect(requested.pathname).toBe('/recipes/search')
    expect(Object.fromEntries(requested.searchParams)).toEqual({ q: 'pizza', limit: '12', skip: '12', sortBy: 'rating', order: 'desc' })
  })
})
