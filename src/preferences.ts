import type { Recipe } from './types'

const FAVORITES_KEY = 'recipe-explorer-favorites'
const RECIPES_KEY = 'recipe-explorer-saved-recipes'
const THEME_KEY = 'recipe-explorer-theme'
const readPreference = (storage: Pick<Storage, 'getItem'>, key: string, legacyKey: string) => storage.getItem(key) ?? storage.getItem(legacyKey)

export type Theme = 'light' | 'dark'

export function readFavoriteIds(storage: Pick<Storage, 'getItem'> = localStorage): number[] {
  try { return JSON.parse(readPreference(storage, FAVORITES_KEY, 'mise-favorites') ?? '[]') as number[] }
  catch { return [] }
}

export function readSavedRecipes(storage: Pick<Storage, 'getItem'> = localStorage): Recipe[] {
  try { return JSON.parse(readPreference(storage, RECIPES_KEY, 'mise-saved-recipes') ?? '[]') as Recipe[] }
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
  const stored = readPreference(storage, THEME_KEY, 'mise-theme')
  return stored === 'light' || stored === 'dark' ? stored : prefersDark ? 'dark' : 'light'
}

export function storeTheme(theme: Theme, storage: Pick<Storage, 'setItem'> = localStorage) { storage.setItem(THEME_KEY, theme) }
