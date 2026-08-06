import { describe, expect, it } from 'vitest'
import { ingredientsToShoppingItems, matchesDietary, readCollections, recordRecentRecipe, scaleIngredient, storeCollections } from './features'
import { recipeFixture } from './test/fixtures'

describe('serving tools', () => {
  it('scales common ingredient quantities', () => {
    expect(scaleIngredient('2 cups flour', 1.5)).toBe('3 cups flour')
    expect(scaleIngredient('1/2 tsp salt', 2)).toBe('1 tsp salt')
    expect(scaleIngredient('Tomatoes, chopped', 2)).toBe('Tomatoes, chopped')
  })
})

describe('personal cooking data', () => {
  it('deduplicates recent recipes and creates shopping items', () => {
    recordRecentRecipe(recipeFixture)
    recordRecentRecipe(recipeFixture)
    expect(JSON.parse(localStorage.getItem('culina-recent-recipes') ?? '[]')).toHaveLength(1)
    expect(ingredientsToShoppingItems(recipeFixture)[0]).toMatchObject({ recipeName: recipeFixture.name, checked: false })
  })

  it('stores named collections', () => {
    storeCollections([{ id: 'weeknight', name: 'Weeknight', recipeIds: [recipeFixture.id] }])
    expect(readCollections()[0].name).toBe('Weeknight')
  })

  it('applies conservative dietary ingredient checks', () => {
    expect(matchesDietary(recipeFixture, ['vegetarian'])).toBe(true)
    expect(matchesDietary({ ...recipeFixture, ingredients: ['Chicken breast'] }, ['vegetarian'])).toBe(false)
  })
})
