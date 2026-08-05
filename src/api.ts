import type { Recipe, RecipeListResponse, SortKey } from './types'

const API_URL = 'https://dummyjson.com/recipes'

async function request<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`Request failed (${response.status})`)
  return response.json() as Promise<T>
}

export function getRecipes(params: {
  page: number; query: string; tag: string; sort: SortKey; signal?: AbortSignal
}) {
  const { page, query, tag, sort, signal } = params
  const base = query
    ? `${API_URL}/search?q=${encodeURIComponent(query)}`
    : tag
      ? `${API_URL}/tag/${encodeURIComponent(tag)}`
      : API_URL
  const search = new URLSearchParams({
    limit: '12', skip: String((page - 1) * 12), sortBy: sort, order: sort === 'name' ? 'asc' : 'desc',
  })
  return request<RecipeListResponse>(`${base}?${search}`, signal)
}

export const getTags = (signal?: AbortSignal) => request<string[]>(`${API_URL}/tags`, signal)
export const getRecipe = (id: string, signal?: AbortSignal) => request<Recipe>(`${API_URL}/${id}`, signal)
