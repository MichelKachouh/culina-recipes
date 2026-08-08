import { createContext } from 'react'

export interface ChefProfileContext {
  chefName: string
  chefAvatar: string
  editChefName: () => void
}

export const ChefContext = createContext<ChefProfileContext>({
  chefName: '',
  chefAvatar: '',
  editChefName: () => undefined,
})
