import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, ListChecks, Pencil, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { readCollections, storeCollections, type RecipeCollection } from '../features/collections/collectionsRepository'
import type { Recipe } from '../types'
import { Header, type ThemeProps } from '../components/ui'

export function CollectionsPage({
  favorites,
  recipes,
  theme,
  toggleTheme,
}: {
  favorites: Set<number>;
  recipes: Recipe[];
} & ThemeProps) {
  const [collections, setCollections] =
    useState<RecipeCollection[]>(readCollections);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState("");
  const [editingName, setEditingName] = useState("");
  const [error, setError] = useState("");
  const updateCollections = (next: RecipeCollection[]) =>
    setCollections(storeCollections(next));
  const create = (event: FormEvent) => {
    event.preventDefault();
    const name = draft.trim();
    if (!name) return;
    if (
      collections.some(
        (collection) =>
          collection.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
    ) {
      setError("That collection already exists.");
      return;
    }
    updateCollections([
      ...collections,
      { id: `collection-${Date.now()}`, name, recipeIds: [] },
    ]);
    setDraft("");
    setError("");
  };
  const rename = (collectionId: string) => {
    const name = editingName.trim();
    if (!name) return;
    if (
      collections.some(
        (collection) =>
          collection.id !== collectionId &&
          collection.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
    ) {
      setError("That collection already exists.");
      return;
    }
    updateCollections(
      collections.map((collection) =>
        collection.id === collectionId ? { ...collection, name } : collection,
      ),
    );
    setEditingId("");
    setError("");
  };
  const toggleRecipe = (collectionId: string, recipeId: number) =>
    updateCollections(
      collections.map((collection) =>
        collection.id === collectionId
          ? {
              ...collection,
              recipeIds: collection.recipeIds.includes(recipeId)
                ? collection.recipeIds.filter((id) => id !== recipeId)
                : [...collection.recipeIds, recipeId],
            }
          : collection,
      ),
    );
  const saved = recipes.filter((recipe) => favorites.has(recipe.id));
  const savedIdKey = saved.map((recipe) => recipe.id).join(",");
  useEffect(() => {
    const savedIds = new Set(savedIdKey.split(",").filter(Boolean).map(Number));
    setCollections((current) => {
      const cleaned = current.map((collection) => ({
        ...collection,
        recipeIds: collection.recipeIds.filter((id) => savedIds.has(id)),
      }));
      const changed = cleaned.some(
        (collection, index) =>
          collection.recipeIds.length !== current[index].recipeIds.length,
      );
      return changed ? storeCollections(cleaned) : current;
    });
  }, [savedIdKey]);
  return (
    <>
      <Header count={favorites.size} theme={theme} toggleTheme={toggleTheme} />
      <main className="utility-page">
        <Link className="back" to="/">
          <ArrowLeft size={17} /> Back to recipes
        </Link>
        <section className="utility-panel">
          <div className="utility-title">
            <div>
              <p className="section-label">YOUR RECIPE BOOK</p>
              <h1>Collections</h1>
              <p>Group saved recipes for any mood, plan, or occasion.</p>
            </div>
          </div>
          <form className="quick-add" onSubmit={create}>
            <input
              aria-label="New collection name"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="e.g. Weeknight favorites"
            />
            <button className="primary">Create</button>
          </form>
          {error && (
            <p className="collection-error" role="alert">
              {error}
            </p>
          )}
          {collections.length === 0 ? (
            <div className="state">
              <div className="state-icon">
                <ListChecks />
              </div>
              <h2>Create your first collection.</h2>
              <p>Give it a name, then add any of your saved recipes.</p>
            </div>
          ) : (
            <div className="collection-grid">
              {collections.map((collection) => (
                <article key={collection.id}>
                  <header>
                    <div>
                      {editingId === collection.id ? (
                        <form
                          className="rename-collection"
                          onSubmit={(event) => {
                            event.preventDefault();
                            rename(collection.id);
                          }}
                        >
                          <input
                            aria-label={`Rename ${collection.name}`}
                            value={editingName}
                            onChange={(event) =>
                              setEditingName(event.target.value)
                            }
                            maxLength={50}
                          />
                          <button>Save</button>
                        </form>
                      ) : (
                        <h2>{collection.name}</h2>
                      )}
                      <span>
                        {collection.recipeIds.length}{" "}
                        {collection.recipeIds.length === 1
                          ? "recipe"
                          : "recipes"}
                      </span>
                    </div>
                    <div className="collection-actions">
                      <button
                        aria-label={`Rename ${collection.name}`}
                        onClick={() => {
                          setEditingId(collection.id);
                          setEditingName(collection.name);
                        }}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        aria-label={`Delete ${collection.name}`}
                        onClick={() =>
                          updateCollections(
                            collections.filter(
                              (item) => item.id !== collection.id,
                            ),
                          )
                        }
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </header>
                  {collection.recipeIds.length > 0 && (
                    <div className="collection-recipes">
                      {collection.recipeIds
                        .map((recipeId) =>
                          saved.find((recipe) => recipe.id === recipeId),
                        )
                        .filter((recipe): recipe is Recipe => Boolean(recipe))
                        .map((recipe) => (
                          <div className="collection-recipe" key={recipe.id}>
                            <Link to={`/recipe/${recipe.id}`}>
                              <img
                                src={recipe.image}
                                alt=""
                                loading="lazy"
                                decoding="async"
                              />
                              <span>
                                <strong>{recipe.name}</strong>
                                <small>
                                  {recipe.cuisine} ·{" "}
                                  {recipe.prepTimeMinutes +
                                    recipe.cookTimeMinutes}{" "}
                                  min
                                </small>
                              </span>
                            </Link>
                            <button
                              aria-label={`Remove ${recipe.name} from ${collection.name}`}
                              onClick={() =>
                                toggleRecipe(collection.id, recipe.id)
                              }
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                  {saved.length === 0 ? (
                    <p>Save recipes with the heart, then organize them here.</p>
                  ) : (
                    <details
                      className="collection-picker"
                      open={collection.recipeIds.length === 0}
                    >
                      <summary>
                        {collection.recipeIds.length
                          ? "Manage recipes"
                          : "Add saved recipes"}
                      </summary>
                      {saved.map((recipe) => (
                        <label key={recipe.id}>
                          <input
                            type="checkbox"
                            checked={collection.recipeIds.includes(recipe.id)}
                            onChange={() =>
                              toggleRecipe(collection.id, recipe.id)
                            }
                          />
                          <img
                            src={recipe.image}
                            alt=""
                            loading="lazy"
                            decoding="async"
                          />
                          <span>{recipe.name}</span>
                        </label>
                      ))}
                    </details>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
