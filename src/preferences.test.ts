import { describe, expect, it } from 'vitest'
import { getInitialTheme, readChefAvatar, readChefName, readFavoriteIds, readSavedRecipes, storeChefAvatar, storeChefName, toggleStoredFavorite } from './preferences'
import { recipeFixture } from './test/fixtures'

describe('favorite persistence', () => {
  it('stores both the id and full recipe for offline saved browsing', () => {
    toggleStoredFavorite(recipeFixture)
    expect(readFavoriteIds()).toEqual([11])
    expect(readSavedRecipes()).toEqual([recipeFixture])
    toggleStoredFavorite(recipeFixture)
    expect(readFavoriteIds()).toEqual([])
    expect(readSavedRecipes()).toEqual([])
  })

  it('recovers from malformed local storage', () => {
    localStorage.setItem('recipe-explorer-favorites', '{broken')
    expect(readFavoriteIds()).toEqual([])
  })
})

describe('theme preference', () => {
  it('uses system dark mode by default and lets stored choice win', () => {
    expect(getInitialTheme(localStorage, true)).toBe('dark')
    localStorage.setItem('recipe-explorer-theme', 'light')
    expect(getInitialTheme(localStorage, true)).toBe('light')
  })
})

describe('chef name preference', () => {
  it('trims, capitalizes, and persists the greeting name', () => {
    expect(storeChefName('  michel ')).toBe('Michel')
    expect(readChefName()).toBe('Michel')
  })

  it('stores and removes a validated profile image', () => {
    const avatar = 'data:image/png;base64,cGljdHVyZQ=='
    expect(storeChefAvatar(avatar)).toBe(avatar)
    expect(readChefAvatar()).toBe(avatar)
    storeChefAvatar('')
    expect(readChefAvatar()).toBe('')
  })
})
