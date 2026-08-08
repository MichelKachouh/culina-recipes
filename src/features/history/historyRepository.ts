import { readJson } from '../../storage/jsonStorage'
import type { Recipe } from '../../types'

const HISTORY_KEY = 'culina-recent-recipes'

export function readRecentRecipes(storage: Pick<Storage, 'getItem'> = localStorage) {
  return readJson<Recipe[]>(HISTORY_KEY, [], storage)
}

export function recordRecentRecipe(
  recipe: Recipe,
  storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage,
) {
  const next = [
    recipe,
    ...readRecentRecipes(storage).filter((item) => item.id !== recipe.id),
  ].slice(0, 8)
  storage.setItem(HISTORY_KEY, JSON.stringify(next))
  return next
}
