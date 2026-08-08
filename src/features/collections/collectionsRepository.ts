import { readJson } from '../../storage/jsonStorage'

const COLLECTIONS_KEY = 'culina-collections'

export interface RecipeCollection {
  id: string
  name: string
  recipeIds: number[]
}

export function readCollections(storage: Pick<Storage, 'getItem'> = localStorage) {
  return readJson<RecipeCollection[]>(COLLECTIONS_KEY, [], storage)
}

export function storeCollections(
  collections: RecipeCollection[],
  storage: Pick<Storage, 'setItem'> = localStorage,
) {
  storage.setItem(COLLECTIONS_KEY, JSON.stringify(collections))
  return collections
}
