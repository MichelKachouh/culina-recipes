import type { Recipe } from './types'

const FAVORITES_KEY = 'mise-favorites'
const RECIPES_KEY = 'mise-saved-recipes'
const THEME_KEY = 'mise-theme'

export type Theme = 'light' | 'dark'

export function readFavoriteIds(storage: Pick<Storage, 'getItem'> = localStorage): number[] {
  try { return JSON.parse(storage.getItem(FAVORITES_KEY) ?? '[]') as number[] }
  catch { return [] }
}

export function readSavedRecipes(storage: Pick<Storage, 'getItem'> = localStorage): Recipe[] {
  try { return JSON.parse(storage.getItem(RECIPES_KEY) ?? '[]') as Recipe[] }
  catch { return [] }
}

export function toggleStoredFavorite(recipe: Recipe, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage) {
  const ids = new Set(readFavoriteIds(storage))
  const recipes = new Map(readSavedRecipes(storage).map((item) => [item.id, item]))
  if (ids.has(recipe.id)) { ids.delete(recipe.id); recipes.delete(recipe.id) }
  else { ids.add(recipe.id); recipes.set(recipe.id, recipe) }
  storage.setItem(FAVORITES_KEY, JSON.stringify([...ids]))
  storage.setItem(RECIPES_KEY, JSON.stringify([...recipes.values()]))
  return ids
}

export function getInitialTheme(storage: Pick<Storage, 'getItem'> = localStorage, prefersDark = matchMedia('(prefers-color-scheme: dark)').matches): Theme {
  const stored = storage.getItem(THEME_KEY)
  return stored === 'light' || stored === 'dark' ? stored : prefersDark ? 'dark' : 'light'
}

export function storeTheme(theme: Theme, storage: Pick<Storage, 'setItem'> = localStorage) { storage.setItem(THEME_KEY, theme) }
