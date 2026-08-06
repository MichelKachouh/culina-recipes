import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearApiCache, getRecipeSuggestions, getRecipes } from './api'

describe('recipe request composition', () => {
  afterEach(() => { clearApiCache(); vi.unstubAllGlobals() })

  it('searches the complete API catalog before paginating results', async () => {
    const recipes = [{
      id: 1, name: 'Summer Salad', cuisine: 'Mediterranean', tags: ['Fresh'], mealType: ['Lunch'],
      ingredients: ['Tomato', 'Feta'], rating: 4.8,
    }]
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ recipes, total: 1, skip: 0, limit: 0 }) })
    vi.stubGlobal('fetch', fetchMock)
    const result = await getRecipes({ page: 1, query: 'feta', tags: [], sort: 'rating' })
    const requested = new URL(fetchMock.mock.calls[0][0] as string)
    expect(requested.pathname).toBe('/recipes')
    expect(Object.fromEntries(requested.searchParams)).toEqual({ limit: '0', skip: '0', sortBy: 'rating', order: 'desc' })
    expect(result.recipes.map((recipe) => recipe.id)).toEqual([1])
  })

  it('filters the full result set by minimum rating before paginating', async () => {
    const recipes = [
      { id: 1, rating: 4.9 },
      { id: 2, rating: 4.4 },
      { id: 3, rating: 4.8 },
    ]
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ recipes, total: 3, skip: 0, limit: 0 }) })
    vi.stubGlobal('fetch', fetchMock)
    const result = await getRecipes({ page: 1, query: '', tags: [], sort: 'rating', minRating: 4.8 })
    const requested = new URL(fetchMock.mock.calls[0][0] as string)
    expect(requested.searchParams.get('limit')).toBe('0')
    expect(result.recipes.map((recipe) => recipe.id)).toEqual([1, 3])
    expect(result.total).toBe(2)
  })

  it('combines multiple category choices with rating filtering', async () => {
    const recipes = [
      { id: 1, rating: 4.9, mealType: ['Dinner'] },
      { id: 2, rating: 4.8, mealType: ['Lunch'] },
      { id: 3, rating: 4.9, mealType: ['Dessert'] },
    ]
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ recipes, total: 3, skip: 0, limit: 0 }) }))
    const result = await getRecipes({ page: 1, query: '', tags: ['Dinner', 'Lunch'], sort: 'rating', minRating: 4.8 })
    expect(result.recipes.map((recipe) => recipe.id)).toEqual([1, 2])
  })

  it('suggests recipes by ingredient from the full catalog', async () => {
    const recipes = [{ id: 1, name: 'Garden Salad', cuisine: 'Greek', tags: ['Fresh'], ingredients: ['Feta'], mealType: ['Lunch'] }]
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ recipes, total: 1, skip: 0, limit: 0 }) }))
    expect((await getRecipeSuggestions('feta')).map((recipe) => recipe.name)).toEqual(['Garden Salad'])
  })
})
