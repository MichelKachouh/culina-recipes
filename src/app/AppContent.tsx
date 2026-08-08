import { useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { ChefContext } from './ChefContext'
import { WelcomeDialog } from '../components/ui'
import { useChefName, useFavorites, useTheme } from '../hooks'
import { CollectionsPage } from '../pages/CollectionsPage'
import { HomePage } from '../pages/HomePage'
import { RecipeDetailPage } from '../pages/RecipeDetailPage'
import { ShoppingPage } from '../pages/ShoppingPage'

export function AppContent() {
  const { favorites, savedRecipes, toggle } = useFavorites();
  const { theme, toggleTheme } = useTheme();
  const { chefName, chefAvatar, saveChefProfile } = useChefName();
  const [editingName, setEditingName] = useState(!chefName);
  return (
    <ChefContext.Provider
      value={{ chefName, chefAvatar, editChefName: () => setEditingName(true) }}
    >
      {editingName && (
        <WelcomeDialog
          initialName={chefName}
          initialAvatar={chefAvatar}
          onSave={(name, avatar) => {
            saveChefProfile(name, avatar);
            setEditingName(false);
          }}
          onClose={() => setEditingName(false)}
        />
      )}
      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              favorites={favorites}
              cachedFavorites={savedRecipes}
              toggle={toggle}
              theme={theme}
              toggleTheme={toggleTheme}
            />
          }
        />
        <Route
          path="/recipe/:id"
          element={
            <RecipeDetailPage
              favorites={favorites}
              toggle={toggle}
              theme={theme}
              toggleTheme={toggleTheme}
            />
          }
        />
        <Route
          path="/shopping"
          element={
            <ShoppingPage
              count={favorites.size}
              theme={theme}
              toggleTheme={toggleTheme}
            />
          }
        />
        <Route
          path="/collections"
          element={
            <CollectionsPage
              favorites={favorites}
              recipes={savedRecipes}
              theme={theme}
              toggleTheme={toggleTheme}
            />
          }
        />
      </Routes>
    </ChefContext.Provider>
  );
}
