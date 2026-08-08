import { readJson } from '../../storage/jsonStorage'
import type { Recipe } from '../../types'

const SHOPPING_KEY = 'culina-shopping-list'

export interface ShoppingItem {
  id: string
  text: string
  recipeName: string
  checked: boolean
}

export function readShoppingList(storage: Pick<Storage, 'getItem'> = localStorage) {
  return readJson<ShoppingItem[]>(SHOPPING_KEY, [], storage)
}

export function storeShoppingList(
  items: ShoppingItem[],
  storage: Pick<Storage, 'setItem'> = localStorage,
) {
  storage.setItem(SHOPPING_KEY, JSON.stringify(items))
  return items
}

export function ingredientsToShoppingItems(recipe: Recipe): ShoppingItem[] {
  return recipe.ingredients.map((text, index) => ({
    id: `${recipe.id}-${index}`,
    text,
    recipeName: recipe.name,
    checked: false,
  }))
}
