export function updateCollectionParams(current: URLSearchParams, values: Record<string, string>) {
  const next = new URLSearchParams(current)
  Object.entries(values).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key))
  return next
}

export function searchParams(current: URLSearchParams, query: string) {
  return updateCollectionParams(current, { q: query.trim(), page: '', tag: '' })
}

export function tagParams(current: URLSearchParams, tag: string) {
  return updateCollectionParams(current, { tag, q: '', page: '' })
}
