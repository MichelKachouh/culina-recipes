export function readJson<T>(
  key: string,
  fallback: T,
  storage: Pick<Storage, 'getItem'> = localStorage,
): T {
  try {
    return JSON.parse(storage.getItem(key) ?? '') as T
  } catch {
    return fallback
  }
}
