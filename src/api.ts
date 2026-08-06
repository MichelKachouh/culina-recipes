import type { Recipe, RecipeListResponse, SortKey } from './types'
import { matchesDietary, type DietaryKey } from './features'

const API_URL = 'https://dummyjson.com/recipes'
const responseCache = new Map<string, unknown>()

async function request<T>(url: string, signal?: AbortSignal): Promise<T> {
  if (responseCache.has(url)) return responseCache.get(url) as T
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`Request failed (${response.status})`)
  const data = await response.json() as T
  responseCache.set(url, data)
  return data
}

export function getRecipes(params: {
  page: number; query: string; tags: string[]; diets?: DietaryKey[]; sort: SortKey; minRating?: number; signal?: AbortSignal
}) {
  const { page, query, tags, diets = [], sort, minRating = 0, signal } = params
  const clientFiltered = Boolean(query || minRating || tags.length || diets.length)
  const url = new URL(API_URL)
  url.searchParams.set('limit', clientFiltered ? '0' : '12')
  url.searchParams.set('skip', clientFiltered ? '0' : String((page - 1) * 12))
  url.searchParams.set('sortBy', sort)
  url.searchParams.set('order', sort === 'name' ? 'asc' : 'desc')
  return request<RecipeListResponse>(url.toString(), signal).then((response) => {
    if (!clientFiltered) return response
    const needle = query.trim().toLocaleLowerCase()
    const matching = response.recipes.filter((recipe) => {
      const searchable = needle ? [recipe.name, recipe.cuisine, ...recipe.tags, ...recipe.mealType, ...recipe.ingredients] : []
      const matchesQuery = !needle || searchable.some((value) => value.toLocaleLowerCase().includes(needle))
      return matchesQuery && matchesDietary(recipe, diets) && recipe.rating >= minRating && (!tags.length || tags.some((tag) => recipe.mealType.includes(tag)))
    })
    const start = (page - 1) * 12
    return { recipes: matching.slice(start, start + 12), total: matching.length, skip: start, limit: 12 }
  })
}

export const getCategories = async (signal?: AbortSignal) => {
  const response = await request<RecipeListResponse>(`${API_URL}?limit=0&select=mealType`, signal)
  return [...new Set(response.recipes.flatMap((recipe) => recipe.mealType))].sort((a, b) => a.localeCompare(b))
}
export const getRecipe = (id: string, signal?: AbortSignal) => request<Recipe>(`${API_URL}/${id}`, signal)
export const getRecipeSuggestions = (query: string, signal?: AbortSignal) => {
  const needle = query.trim().toLocaleLowerCase()
  if (needle.length < 2) return Promise.resolve<Recipe[]>([])
  return request<RecipeListResponse>(`${API_URL}?limit=0`, signal).then((response) => response.recipes.filter((recipe) =>
    [recipe.name, recipe.cuisine, ...recipe.tags, ...recipe.ingredients].some((value) => value.toLocaleLowerCase().includes(needle)),
  ).slice(0, 6))
}
export const prefetchRecipe = (id: number) => { void getRecipe(String(id)).catch(() => undefined) }
export const clearApiCache = () => responseCache.clear()
