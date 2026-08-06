import { useCallback, useEffect, useState } from 'react'
import { getInitialTheme, readChefAvatar, readChefName, readFavoriteIds, readSavedRecipes, storeChefAvatar, storeChefName, storeTheme, toggleStoredFavorite, type Theme } from './preferences'
import type { Recipe } from './types'

export function useFavorites() {
  const [favorites, setFavorites] = useState<Set<number>>(() => new Set(readFavoriteIds()))
  const toggle = useCallback((recipe: Recipe) => {
    setFavorites(toggleStoredFavorite(recipe))
  }, [])
  return { favorites, savedRecipes: readSavedRecipes(), toggle }
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  useEffect(() => { document.documentElement.dataset.theme = theme; storeTheme(theme) }, [theme])
  return { theme, toggleTheme: () => setTheme((value) => value === 'light' ? 'dark' : 'light') }
}

export function useChefName() {
  const [chefName, setChefName] = useState(readChefName)
  const [chefAvatar, setChefAvatar] = useState(readChefAvatar)
  return {
    chefName,
    chefAvatar,
    saveChefProfile: (name: string, avatar: string) => {
      setChefName(storeChefName(name))
      setChefAvatar(storeChefAvatar(avatar))
    },
  }
}

export function useFetch<T>(load: (signal: AbortSignal) => Promise<T>, deps: readonly unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError('')
    load(controller.signal).then(setData).catch((reason: unknown) => {
      if (reason instanceof DOMException && reason.name === 'AbortError') return
      setError(reason instanceof Error ? reason.message : 'Something went wrong')
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
    // Dependencies are supplied by the caller for a stable request boundary.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, retry])
  return { data, error, loading, retry: () => setRetry((value) => value + 1) }
}
