import type { Recipe } from './types'

export { readRecentRecipes, recordRecentRecipe } from './features/history/historyRepository'
export {
  ingredientsToShoppingItems,
  readShoppingList,
  storeShoppingList,
  type ShoppingItem,
} from './features/shopping/shoppingRepository'
export {
  readCollections,
  storeCollections,
  type RecipeCollection,
} from './features/collections/collectionsRepository'

export type DietaryKey = 'vegetarian' | 'vegan' | 'glutenFree' | 'dairyFree'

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
