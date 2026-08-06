import type { Recipe } from './types'

const HISTORY_KEY = 'culina-recent-recipes'
const SHOPPING_KEY = 'culina-shopping-list'
const COLLECTIONS_KEY = 'culina-collections'

export type DietaryKey = 'vegetarian' | 'vegan' | 'glutenFree' | 'dairyFree'
export type ShoppingItem = { id: string; text: string; recipeName: string; checked: boolean }
export type RecipeCollection = { id: string; name: string; recipeIds: number[] }

function readJson<T>(key: string, fallback: T, storage: Pick<Storage, 'getItem'> = localStorage): T {
  try { return JSON.parse(storage.getItem(key) ?? '') as T }
  catch { return fallback }
}

export function readRecentRecipes(storage: Pick<Storage, 'getItem'> = localStorage) {
  return readJson<Recipe[]>(HISTORY_KEY, [], storage)
}

export function recordRecentRecipe(recipe: Recipe, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage) {
  const next = [recipe, ...readRecentRecipes(storage).filter((item) => item.id !== recipe.id)].slice(0, 8)
  storage.setItem(HISTORY_KEY, JSON.stringify(next))
  return next
}

export function readShoppingList(storage: Pick<Storage, 'getItem'> = localStorage) {
  return readJson<ShoppingItem[]>(SHOPPING_KEY, [], storage)
}

export function storeShoppingList(items: ShoppingItem[], storage: Pick<Storage, 'setItem'> = localStorage) {
  storage.setItem(SHOPPING_KEY, JSON.stringify(items))
  return items
}

export function ingredientsToShoppingItems(recipe: Recipe): ShoppingItem[] {
  return recipe.ingredients.map((text, index) => ({ id: `${recipe.id}-${index}`, text, recipeName: recipe.name, checked: false }))
}

export function readCollections(storage: Pick<Storage, 'getItem'> = localStorage) {
  return readJson<RecipeCollection[]>(COLLECTIONS_KEY, [], storage)
}

export function storeCollections(collections: RecipeCollection[], storage: Pick<Storage, 'setItem'> = localStorage) {
  storage.setItem(COLLECTIONS_KEY, JSON.stringify(collections))
  return collections
}

const fractions: Record<string, number> = { '¼': .25, '½': .5, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': .125, '⅜': .375, '⅝': .625, '⅞': .875 }

function parseAmount(value: string) {
  if (value in fractions) return fractions[value]
  if (value.includes('/')) { const [top, bottom] = value.split('/').map(Number); return bottom ? top / bottom : 0 }
  return Number(value)
}

function formatAmount(value: number) {
  const rounded = Math.round(value * 100) / 100
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(/^0/, '')
}

export function scaleIngredient(ingredient: string, multiplier: number) {
  return ingredient.replace(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞])\b/u, (amount) => {
    const value = amount.includes(' ') ? amount.split(' ').reduce((sum, part) => sum + parseAmount(part), 0) : parseAmount(amount)
    return formatAmount(value * multiplier)
  })
}

const animalProducts = /\b(beef|chicken|pork|lamb|turkey|fish|salmon|shrimp|prawn|tuna|bacon|sausage|meat)\b/i
const dairyProducts = /\b(milk|butter|cheese|cream|yogurt|mozzarella|parmesan|feta)\b/i
const eggProducts = /\beggs?\b/i
const glutenProducts = /\b(flour|bread|pasta|noodles|couscous|tortilla|soy sauce|breadcrumbs?|dough)\b/i

export function matchesDietary(recipe: Recipe, diets: DietaryKey[]) {
  if (!diets.length) return true
  const text = `${recipe.name} ${recipe.tags.join(' ')} ${recipe.ingredients.join(' ')}`
  return diets.every((diet) => {
    if (diet === 'vegetarian') return !animalProducts.test(text)
    if (diet === 'vegan') return !animalProducts.test(text) && !dairyProducts.test(text) && !eggProducts.test(text)
    if (diet === 'dairyFree') return !dairyProducts.test(text)
    return !glutenProducts.test(text)
  })
}
