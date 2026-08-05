import { useCallback, useEffect, useState } from 'react'

export function useFavorites() {
  const [favorites, setFavorites] = useState<Set<number>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem('mise-favorites') ?? '[]') as number[]) }
    catch { return new Set() }
  })
  const toggle = useCallback((id: number) => {
    setFavorites((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id); else next.add(id)
      localStorage.setItem('mise-favorites', JSON.stringify([...next]))
      return next
    })
  }, [])
  return { favorites, toggle }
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
