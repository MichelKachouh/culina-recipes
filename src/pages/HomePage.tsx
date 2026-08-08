import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Bookmark, ChefHat, History, Leaf, Search, Sparkles, Star, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { getCategories, getRecipe, getRecipeSuggestions, getRecipes } from '../api'
import { matchesDietary, type DietaryKey } from '../features'
import { readRecentRecipes } from '../features/history/historyRepository'
import { useFetch } from '../hooks'
import type { Recipe, SortKey } from '../types'
import { updateCollectionParams } from '../urlState'
import { Brand, ChoiceMenu, DietaryFilter, ErrorState, Header, RecipeCard, Skeletons, TagFilter, type FavoriteHandler, type ThemeProps } from '../components/ui'
import { dietOptions } from '../domain/dietary'

export function HomePage({
  favorites,
  cachedFavorites,
  toggle,
  theme,
  toggleTheme,
}: {
  favorites: Set<number>;
  cachedFavorites: Recipe[];
  toggle: FavoriteHandler;
} & ThemeProps) {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const query = params.get("q") ?? "";
  const selectedTags = (params.get("tags") ?? params.get("tag") ?? "")
    .split(",")
    .filter(Boolean);
  const diets = (params.get("diet") ?? "")
    .split(",")
    .filter(Boolean) as DietaryKey[];
  const sort = (params.get("sort") as SortKey) || "rating";
  const minRating = Number(params.get("rating")) || 0;
  const favoritesOnly = params.get("favorites") === "true";
  const [draft, setDraft] = useState(query);
  useEffect(() => setDraft(query), [query]);
  const recipes = useFetch(
    (signal) =>
      getRecipes({
        page,
        query,
        tags: selectedTags,
        diets,
        sort,
        minRating,
        signal,
      }),
    [page, query, selectedTags.join(","), diets.join(","), sort, minRating],
  );
  const suggestions = useFetch(
    (signal) => getRecipeSuggestions(draft, signal),
    [draft],
  );
  const recent = useMemo(() => readRecentRecipes(), []);
  const categories = useFetch((signal) => getCategories(signal), []);
  const saved = useFetch(
    async (signal) => {
      const cachedIds = new Set(cachedFavorites.map((recipe) => recipe.id));
      const missing = [...favorites].filter((id) => !cachedIds.has(id));
      const fetched = await Promise.all(
        missing.map((id) => getRecipe(String(id), signal).catch(() => null)),
      );
      return [
        ...cachedFavorites,
        ...fetched.filter((item): item is Recipe => item !== null),
      ]
        .filter(
          (recipe) =>
            recipe.rating >= minRating &&
            matchesDietary(recipe, diets) &&
            (!selectedTags.length ||
              selectedTags.some((category) =>
                recipe.mealType.includes(category),
              )),
        )
        .sort((a, b) =>
          sort === "name" ? a.name.localeCompare(b.name) : b[sort] - a[sort],
        );
    },
    [
      [...favorites].join(","),
      sort,
      minRating,
      selectedTags.join(","),
      diets.join(","),
    ],
  );
  const update = (values: Record<string, string>) =>
    setParams(updateCollectionParams(params, values));
  const visible = useMemo(
    () => (favoritesOnly ? (saved.data ?? []) : (recipes.data?.recipes ?? [])),
    [favoritesOnly, recipes.data, saved.data],
  );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    update({ q: draft.trim(), page: "", tag: "" });
  };
  const clearAll = () => {
    setDraft("");
    setParams({});
  };
  const totalPages = Math.max(1, Math.ceil((recipes.data?.total ?? 0) / 12));
  const hasFilters = Boolean(
    query || selectedTags.length || diets.length || minRating || favoritesOnly,
  );

  return (
    <>
      <Header count={favorites.size} theme={theme} toggleTheme={toggleTheme} />
      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="kicker">
              <Sparkles size={14} /> The art of everyday dining
            </p>
            <h1>
              Remarkable food,
              <br />
              beautifully <em>considered.</em>
            </h1>
            <p className="intro">
              A refined collection of recipes selected for memorable tables,
              quiet evenings, and the pleasure of cooking well.
            </p>
            <a className="hero-cta" href="#collection">
              Browse recipes <ArrowRight size={17} />
            </a>
          </div>
          <div className="hero-art" aria-hidden="true">
            <span className="orbit orbit-one" />
            <span className="orbit orbit-two" />
            <div className="hero-note">
              <ChefHat />
              <strong>{recipes.data?.total ?? "—"}</strong>
              <span>curated recipes</span>
            </div>
            <p>THE CULINA EDIT</p>
          </div>
        </section>
        {recent.length > 0 && !hasFilters && (
          <section className="recent" aria-labelledby="recent-title">
            <div className="recent-heading">
              <p className="section-label">
                <History size={13} /> PICK UP WHERE YOU LEFT OFF
              </p>
              <h2 id="recent-title">Recently viewed</h2>
            </div>
            <div className="recent-strip">
              {recent.slice(0, 4).map((item) => (
                <RecipeCard
                  key={item.id}
                  recipe={item}
                  active={favorites.has(item.id)}
                  toggle={toggle}
                />
              ))}
            </div>
          </section>
        )}
        <section
          className="explore"
          id="collection"
          aria-labelledby="explore-heading"
        >
          <div className="section-heading">
            <div>
              <p className="section-label">THE COLLECTION</p>
              <h2 id="explore-heading">
                {favoritesOnly
                  ? "Your saved recipes"
                  : "Find your next favorite"}
              </h2>
              <p>
                {favoritesOnly
                  ? "All the dishes you want to return to, kept in one place."
                  : "Search by recipe name, browse a category, or sort the full collection."}
              </p>
            </div>
            {hasFilters && (
              <button className="clear-saved" onClick={clearAll}>
                <X size={16} /> Clear all
              </button>
            )}
          </div>
          <div className="toolbar">
            <form className="search" onSubmit={submit} role="search">
              <Search size={20} />
              <input
                type="search"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Search recipes by name…"
                aria-label="Search recipes"
              />
              {draft && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft("");
                    update({ q: "", page: "" });
                  }}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
              <button className="search-submit" type="submit">
                Search
              </button>
              {draft.trim().length >= 2 &&
                suggestions.data &&
                suggestions.data.length > 0 &&
                draft !== query && (
                  <div
                    className="search-suggestions"
                    role="listbox"
                    aria-label="Recipe suggestions"
                  >
                    {suggestions.data.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        onClick={() => {
                          setDraft(item.name);
                          update({ q: item.name, page: "" });
                        }}
                      >
                        <img
                          src={item.image}
                          alt=""
                          loading="lazy"
                          decoding="async"
                        />
                        <span>
                          <strong>{item.name}</strong>
                          <small>
                            {item.cuisine} · {item.tags[0]}
                          </small>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
            </form>
            <TagFilter
              tags={categories.data ?? []}
              values={selectedTags}
              onChange={(nextTags) =>
                update({ tags: nextTags.join(","), tag: "", page: "" })
              }
            />
            <DietaryFilter
              values={diets}
              onChange={(next) => update({ diet: next.join(","), page: "" })}
            />
            <ChoiceMenu
              label="Minimum rating"
              icon={<Star size={16} fill="currentColor" />}
              value={minRating ? String(minRating) : ""}
              onChange={(rating) => update({ rating, page: "" })}
              options={[
                { value: "", label: "Any rating" },
                { value: "4", label: "4.0 and up" },
                { value: "4.5", label: "4.5 and up" },
                { value: "4.8", label: "4.8 and up" },
              ]}
            />
            <ChoiceMenu
              label="Sort recipes"
              value={sort}
              onChange={(nextSort) => update({ sort: nextSort, page: "" })}
              options={[
                { value: "rating", label: "Highest rated" },
                { value: "name", label: "Name A–Z" },
                { value: "cookTimeMinutes", label: "Cook time" },
              ]}
            />
          </div>
          {hasFilters && (
            <div className="active-filter-row">
              <div className="active-filters" aria-label="Active filters">
                {favoritesOnly && (
                  <span>
                    Saved only{" "}
                    <button
                      aria-label="Remove saved filter"
                      onClick={() => update({ favorites: "", page: "" })}
                    >
                      <X size={13} />
                    </button>
                  </span>
                )}
                {query && (
                  <span>
                    Search: {query}{" "}
                    <button
                      aria-label="Remove search filter"
                      onClick={() => {
                        setDraft("");
                        update({ q: "", page: "" });
                      }}
                    >
                      <X size={13} />
                    </button>
                  </span>
                )}
                {selectedTags.map((tag) => (
                  <span key={tag}>
                    {tag}{" "}
                    <button
                      aria-label={`Remove ${tag} filter`}
                      onClick={() =>
                        update({
                          tags: selectedTags
                            .filter((value) => value !== tag)
                            .join(","),
                          tag: "",
                          page: "",
                        })
                      }
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
                {diets.map((diet) => (
                  <span key={diet}>
                    <Leaf size={13} />{" "}
                    {dietOptions.find((option) => option.value === diet)?.label}
                    <button
                      aria-label={`Remove ${diet} filter`}
                      onClick={() =>
                        update({
                          diet: diets
                            .filter((value) => value !== diet)
                            .join(","),
                          page: "",
                        })
                      }
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
                {minRating > 0 && (
                  <span>
                    <Star size={13} fill="currentColor" />{" "}
                    {minRating.toFixed(1)}+{" "}
                    <button
                      aria-label="Remove rating filter"
                      onClick={() => update({ rating: "", page: "" })}
                    >
                      <X size={13} />
                    </button>
                  </span>
                )}
              </div>
              <button className="clear-all-filters" onClick={clearAll}>
                <X size={14} /> Clear all filters
              </button>
            </div>
          )}
          <div className="results-row">
            <p>
              {favoritesOnly
                ? `${visible.length} saved ${visible.length === 1 ? "recipe" : "recipes"}`
                : query
                  ? `Results for “${query}”`
                  : selectedTags.length
                    ? `${selectedTags.length === 1 ? selectedTags[0] : `${selectedTags.length} categories`} recipes`
                    : "All recipes"}
            </p>
            {recipes.data && !favoritesOnly && (
              <span>
                {recipes.data.total} recipes · Page {page} of {totalPages}
              </span>
            )}
          </div>
          {(favoritesOnly ? saved.loading : recipes.loading) ? (
            <Skeletons />
          ) : (favoritesOnly ? saved.error : recipes.error) ? (
            <ErrorState retry={favoritesOnly ? saved.retry : recipes.retry} />
          ) : visible.length === 0 ? (
            <div className="state">
              <div className="state-icon">
                <Bookmark />
              </div>
              <h2>
                {favoritesOnly
                  ? "Your saved list is ready for its first recipe."
                  : "No recipes found."}
              </h2>
              <p>
                {favoritesOnly
                  ? "Use the heart on any recipe to keep it here."
                  : "Try a broader name or clear the active filters."}
              </p>
              {hasFilters && (
                <button className="primary" onClick={clearAll}>
                  View all recipes
                </button>
              )}
            </div>
          ) : (
            <div className="grid">
              {visible.map((recipe) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  active={favorites.has(recipe.id)}
                  toggle={toggle}
                />
              ))}
            </div>
          )}
          {!recipes.loading &&
            !recipes.error &&
            !favoritesOnly &&
            totalPages > 1 && (
              <nav className="pagination" aria-label="Recipe pages">
                <button
                  disabled={page === 1}
                  onClick={() => update({ page: String(page - 1) })}
                >
                  <ArrowLeft size={17} /> Previous
                </button>
                <span>
                  <strong>{page}</strong> / {totalPages}
                </span>
                <button
                  disabled={page >= totalPages}
                  onClick={() => update({ page: String(page + 1) })}
                >
                  Next <ArrowRight size={17} />
                </button>
              </nav>
            )}
        </section>
      </main>
      <footer>
        <Brand />
        <p>A considered collection for the modern table.</p>
        <span>Powered by DummyJSON</span>
      </footer>
    </>
  );
}
