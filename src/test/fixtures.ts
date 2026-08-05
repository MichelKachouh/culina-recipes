import type { Recipe } from '../types'

export const recipeFixture: Recipe = {
  id: 11, name: 'Test Pasta', ingredients: ['Pasta', 'Tomato'], instructions: ['Boil pasta', 'Add sauce'],
  prepTimeMinutes: 10, cookTimeMinutes: 20, servings: 2, difficulty: 'Easy', cuisine: 'Italian',
  caloriesPerServing: 410, tags: ['Italian'], image: 'https://example.com/pasta.webp', rating: 4.8,
  reviewCount: 120, mealType: ['Dinner'],
}
