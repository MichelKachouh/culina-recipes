import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Camera,
  ChefHat,
  ChevronDown,
  Clock3,
  Heart,
  History,
  Leaf,
  ListChecks,
  Maximize2,
  Minus,
  Moon,
  Pencil,
  Plus,
  Search,
  Share2,
  ShoppingBasket,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Timer,
  Trash2,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  getCategories,
  getRecipe,
  getRecipeSuggestions,
  getRecipes,
  prefetchRecipe,
} from "./api";
import {
  matchesDietary,
  ingredientsToShoppingItems,
  readCollections,
  readRecentRecipes,
  readShoppingList,
  recordRecentRecipe,
  scaleIngredient,
  storeCollections,
  storeShoppingList,
  type RecipeCollection,
  type ShoppingItem,
  type DietaryKey,
} from "./features";
import { useChefName, useFavorites, useFetch, useTheme } from "./hooks";
import type { Recipe, SortKey } from "./types";
import { updateCollectionParams } from "./urlState";
import "./App.css";

type FavoriteHandler = (recipe: Recipe) => void;
type ThemeProps = { theme: "light" | "dark"; toggleTheme: () => void };
type ChefProps = {
  chefName: string;
  chefAvatar: string;
  editChefName: () => void;
};
const ChefContext = createContext<ChefProps>({
  chefName: "",
  chefAvatar: "",
  editChefName: () => undefined,
});

function chefInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toLocaleUpperCase();
}

function Brand() {
  return (
    <Link className="brand" to="/" aria-label="Culina home">
      <span className="brand-mark">
        <UtensilsCrossed size={18} />
      </span>
      <span>
        <strong>Culina</strong>
        <small>Maison</small>
      </span>
    </Link>
  );
}

function Header({ count, theme, toggleTheme }: { count: number } & ThemeProps) {
  const { chefName, chefAvatar, editChefName } = useContext(ChefContext);
  return (
    <header className="site-header">
      <Brand />
      <nav className="header-actions" aria-label="Personal controls">
        {chefName && (
          <button
            className="chef-greeting"
            onClick={editChefName}
            aria-label={`Hi ${chefName}. Edit your profile`}
          >
            <span className="avatar">
              {chefAvatar ? (
                <img src={chefAvatar} alt="" />
              ) : (
                chefInitials(chefName)
              )}
            </span>
            <span>Hi, {chefName}</span>
          </button>
        )}
        <Link
          className="utility-link"
          to="/collections"
          aria-label="Recipe collections"
        >
          <ListChecks size={18} />
          <span>Collections</span>
        </Link>
        <Link
          className="utility-link"
          to="/shopping"
          aria-label="Shopping list"
        >
          <ShoppingBasket size={18} />
          <span>Shopping</span>
        </Link>
        <button
          className="icon-button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
        >
          {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <Link
          className="saved-link"
          to="/?favorites=true"
          aria-label={`Saved recipes${count ? `, ${count} saved` : ""}`}
        >
          <Heart size={18} />
          <span>Saved</span>
          {count > 0 && <b>{count}</b>}
        </Link>
      </nav>
    </header>
  );
}

function WelcomeDialog({
  initialName,
  initialAvatar,
  onSave,
  onClose,
}: {
  initialName: string;
  initialAvatar: string;
  onSave: (name: string, avatar: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [avatar, setAvatar] = useState(initialAvatar);
  const [avatarError, setAvatarError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
    document.body.classList.add("modal-open");
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.classList.remove("modal-open");
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim()) onSave(name, avatar);
  };
  const chooseAvatar = (file?: File) => {
    setAvatarError("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAvatarError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarError("Choose an image smaller than 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () =>
      setAvatar(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () =>
      setAvatarError("That image could not be read. Please try another.");
    reader.readAsDataURL(file);
  };
  return (
    <div className="welcome-backdrop">
      <section
        className="welcome-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
      >
        <button
          className="welcome-close"
          type="button"
          onClick={onClose}
          aria-label="Close profile setup"
        >
          <X size={20} />
        </button>
        <div className="profile-avatar">
          {avatar ? (
            <img src={avatar} alt="Profile preview" />
          ) : (
            <span>{chefInitials(name) || <ChefHat />}</span>
          )}
        </div>
        <p className="section-label">YOUR PERSONAL RECIPE BOOK</p>
        <h2 id="welcome-title">Hello chef, what should we call you?</h2>
        <p>Save dishes you love and make this kitchen feel like your own.</p>
        <form onSubmit={submit}>
          <div className="avatar-actions">
            <label className="avatar-upload" htmlFor="chef-avatar">
              <Camera size={16} />
              {avatar ? "Change photo" : "Add a photo"}
            </label>
            <input
              className="sr-only"
              id="chef-avatar"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => chooseAvatar(event.target.files?.[0])}
            />
            {avatar && (
              <button
                type="button"
                className="avatar-remove"
                onClick={() => {
                  setAvatar("");
                  setAvatarError("");
                }}
              >
                Remove
              </button>
            )}
          </div>
          {avatarError && (
            <p className="avatar-error" role="alert">
              {avatarError}
            </p>
          )}
          <label htmlFor="chef-name">Your name</label>
          <input
            ref={input}
            id="chef-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            placeholder="e.g. John Doe"
            maxLength={40}
          />
          <button className="primary" disabled={!name.trim()}>
            Let’s cook <ArrowRight size={17} />
          </button>
        </form>
        <small>Stored only on this device. You can change it anytime.</small>
      </section>
    </div>
  );
}

function FavoriteButton({
  recipe,
  active,
  toggle,
  large = false,
}: {
  recipe: Recipe;
  active: boolean;
  toggle: FavoriteHandler;
  large?: boolean;
}) {
  return (
    <button
      className={`heart ${active ? "active" : ""} ${large ? "heart-large" : ""}`}
      onClick={(event) => {
        event.preventDefault();
        toggle(recipe);
      }}
      aria-label={`${active ? "Remove" : "Save"} ${recipe.name}`}
      aria-pressed={active}
    >
      <Heart size={large ? 19 : 18} fill={active ? "currentColor" : "none"} />
      {large && <span>{active ? "Saved to collection" : "Save recipe"}</span>}
    </button>
  );
}

function RecipeCard({
  recipe,
  active,
  toggle,
}: {
  recipe: Recipe;
  active: boolean;
  toggle: FavoriteHandler;
}) {
  const totalTime = recipe.prepTimeMinutes + recipe.cookTimeMinutes;
  return (
    <article
      className="card"
      onMouseEnter={() => prefetchRecipe(recipe.id)}
      onFocus={() => prefetchRecipe(recipe.id)}
    >
      <div className="card-image">
        <Link to={`/recipe/${recipe.id}`} aria-label={`View ${recipe.name}`}>
          <img
            src={recipe.image}
            alt={recipe.name}
            loading="lazy"
            decoding="async"
          />
          <span className="cuisine">{recipe.cuisine}</span>
        </Link>
        <FavoriteButton recipe={recipe} active={active} toggle={toggle} />
      </div>
      <Link to={`/recipe/${recipe.id}`} className="card-link">
        <div className="card-body">
          <div className="card-topline">
            <p className="eyebrow">{recipe.tags[0] ?? recipe.mealType[0]}</p>
            <span
              className={`difficulty difficulty-${recipe.difficulty.toLowerCase()}`}
            >
              {recipe.difficulty}
            </span>
          </div>
          <h2>{recipe.name}</h2>
          <div className="meta">
            <span>
              <Star size={15} fill="currentColor" /> {recipe.rating.toFixed(1)}
            </span>
            <span>
              <Clock3 size={15} /> {totalTime} min
            </span>
            <span>
              <Users size={15} /> {recipe.servings}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}

function Skeletons() {
  return (
    <div className="grid" aria-label="Loading recipes" aria-live="polite">
      {Array.from({ length: 6 }, (_, i) => (
        <div className="card skeleton" key={i}>
          <div className="skeleton-image" />
          <div className="card-body">
            <span />
            <strong />
            <small />
          </div>
        </div>
      ))}
    </div>
  );
}
function ErrorState({ retry }: { retry: () => void }) {
  return (
    <div className="state" role="alert">
      <div className="state-icon">!</div>
      <h2>We couldn’t load the recipes.</h2>
      <p>Check your connection, then try opening the kitchen again.</p>
      <button className="primary" onClick={retry}>
        Try again
      </button>
    </div>
  );
}

function TagFilter({
  tags,
  values,
  onChange,
}: {
  tags: string[];
  values: string[];
  onChange: (tags: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);
  const toggle = (tag: string) =>
    onChange(
      values.includes(tag)
        ? values.filter((value) => value !== tag)
        : [...values, tag],
    );
  const label =
    values.length === 0
      ? "All categories"
      : values.length === 1
        ? values[0]
        : `${values.length} categories`;
  return (
    <div className="filter-menu" ref={container}>
      <button
        type="button"
        className="filter-trigger"
        aria-label="Filter by categories"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <SlidersHorizontal size={17} />
        <span>{label}</span>
        {values.length > 0 && <b>{values.length}</b>}
        <ChevronDown className={open ? "open" : ""} size={17} />
      </button>
      {open && (
        <div className="filter-popover">
          <div className="popover-heading">
            <div>
              <strong>Categories</strong>
              <small>Choose one or more</small>
            </div>
            {values.length > 0 && (
              <button type="button" onClick={() => onChange([])}>
                Clear
              </button>
            )}
          </div>
          <div
            className="filter-scroll"
            role="listbox"
            aria-label="Recipe categories"
            aria-multiselectable="true"
          >
            {tags.map((tag) => (
              <button
                type="button"
                role="option"
                aria-selected={values.includes(tag)}
                className={values.includes(tag) ? "selected" : ""}
                key={tag}
                onClick={() => toggle(tag)}
              >
                <span className="checkmark">{values.includes(tag) && "✓"}</span>
                {tag}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="popover-done"
            onClick={() => setOpen(false)}
          >
            Show recipes
          </button>
        </div>
      )}
    </div>
  );
}

function ChoiceMenu({
  label,
  icon,
  value,
  options,
  onChange,
}: {
  label: string;
  icon?: ReactNode;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const selected =
    options.find((option) => option.value === value)?.label ?? options[0].label;
  return (
    <div className="filter-menu choice-menu" ref={container}>
      <button
        type="button"
        className="filter-trigger"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {icon}
        <span>{selected}</span>
        <ChevronDown className={open ? "open" : ""} size={17} />
      </button>
      {open && (
        <div className="filter-popover choice-popover">
          <div className="popover-heading">
            <strong>{label}</strong>
          </div>
          <div className="filter-scroll" role="listbox" aria-label={label}>
            {options.map((option) => (
              <button
                type="button"
                role="option"
                aria-selected={option.value === value}
                className={option.value === value ? "selected" : ""}
                key={option.value}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
              >
                <span className="checkmark">
                  {option.value === value && "✓"}
                </span>
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const dietOptions: { value: DietaryKey; label: string }[] = [
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
  { value: "glutenFree", label: "Gluten-free" },
  { value: "dairyFree", label: "Dairy-free" },
];
function DietaryFilter({
  values,
  onChange,
}: {
  values: DietaryKey[];
  onChange: (values: DietaryKey[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const toggle = (diet: DietaryKey) =>
    onChange(
      values.includes(diet)
        ? values.filter((value) => value !== diet)
        : [...values, diet],
    );
  return (
    <div className="filter-menu dietary-menu" ref={container}>
      <button
        type="button"
        className="filter-trigger"
        aria-label="Filter by dietary needs"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Leaf size={17} />
        <span>
          {values.length ? `${values.length} dietary` : "Dietary needs"}
        </span>
        <ChevronDown className={open ? "open" : ""} size={17} />
      </button>
      {open && (
        <div className="filter-popover choice-popover">
          <div className="popover-heading">
            <div>
              <strong>Dietary needs</strong>
              <small>Best-effort ingredient matching</small>
            </div>
          </div>
          <div
            className="filter-scroll"
            role="listbox"
            aria-label="Dietary needs"
            aria-multiselectable="true"
          >
            {dietOptions.map((option) => (
              <button
                type="button"
                role="option"
                aria-selected={values.includes(option.value)}
                className={values.includes(option.value) ? "selected" : ""}
                key={option.value}
                onClick={() => toggle(option.value)}
              >
                <span className="checkmark">
                  {values.includes(option.value) && "✓"}
                </span>
                {option.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="popover-done"
            onClick={() => setOpen(false)}
          >
            Apply filters
          </button>
        </div>
      )}
    </div>
  );
}

function Home({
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

function CookingMode({
  recipe,
  onClose,
  onDone,
}: {
  recipe: Recipe;
  onClose: () => void;
  onDone: () => void;
}) {
  const [step, setStep] = useState(0);
  const [wakeActive, setWakeActive] = useState(false);
  const wakeLock = useRef<{ release: () => Promise<void> } | null>(null);
  useEffect(
    () => () => {
      void wakeLock.current?.release();
    },
    [],
  );
  const toggleWake = async () => {
    if (wakeLock.current) {
      await wakeLock.current.release();
      wakeLock.current = null;
      setWakeActive(false);
      return;
    }
    try {
      const sentinel = await (
        navigator as Navigator & {
          wakeLock?: {
            request: (
              type: "screen",
            ) => Promise<{ release: () => Promise<void> }>;
          };
        }
      ).wakeLock?.request("screen");
      if (sentinel) {
        wakeLock.current = sentinel;
        setWakeActive(true);
      }
    } catch {
      setWakeActive(false);
    }
  };
  return (
    <div
      className="cook-mode"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cook-title"
    >
      <header>
        <div>
          <p>COOKING MODE</p>
          <h2 id="cook-title">{recipe.name}</h2>
        </div>
        <button onClick={onClose} aria-label="Close cooking mode">
          <X />
        </button>
      </header>
      <main key={step}>
        <span>
          Step {step + 1} of {recipe.instructions.length}
        </span>
        <strong>{String(step + 1).padStart(2, "0")}</strong>
        <p>{recipe.instructions[step]}</p>
      </main>
      <footer>
        <button
          className="wake-toggle"
          onClick={() => void toggleWake()}
          aria-pressed={wakeActive}
        >
          {wakeActive ? "Screen stays awake" : "Keep screen awake"}
        </button>
        <nav aria-label="Cooking steps">
          <button
            disabled={step === 0}
            onClick={() => setStep((value) => value - 1)}
          >
            <ArrowLeft /> Previous
          </button>
          {step === recipe.instructions.length - 1 ? (
            <button className="cook-done" onClick={onDone}>
              Done <Sparkles />
            </button>
          ) : (
            <button onClick={() => setStep((value) => value + 1)}>
              Next <ArrowRight />
            </button>
          )}
        </nav>
      </footer>
    </div>
  );
}

function Detail({
  favorites,
  toggle,
  theme,
  toggleTheme,
}: { favorites: Set<number>; toggle: FavoriteHandler } & ThemeProps) {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const recipe = useFetch((signal) => getRecipe(id, signal), [id]);
  const [servings, setServings] = useState(1);
  const [cooking, setCooking] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const [shoppingStatus, setShoppingStatus] = useState("");
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);
  useEffect(() => {
    if (recipe.data) {
      recordRecentRecipe(recipe.data);
      setServings(recipe.data.servings);
    }
  }, [recipe.data]);
  if (recipe.loading)
    return (
      <>
        <Header
          count={favorites.size}
          theme={theme}
          toggleTheme={toggleTheme}
        />
        <main className="detail-loading">
          <Skeletons />
        </main>
      </>
    );
  if (recipe.error || !recipe.data)
    return (
      <>
        <Header
          count={favorites.size}
          theme={theme}
          toggleTheme={toggleTheme}
        />
        <main>
          <ErrorState retry={recipe.retry} />
        </main>
      </>
    );
  const item = recipe.data;
  const totalTime = item.prepTimeMinutes + item.cookTimeMinutes;
  const shareRecipe = async () => {
    const data = {
      title: item.name,
      text: `Cook ${item.name} with Culina`,
      url: window.location.href,
    };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(window.location.href);
        setShareStatus("Link copied");
      }
    } catch {
      setShareStatus("");
    }
  };
  const addToShoppingList = () => {
    const existing = readShoppingList();
    const next = [...existing];
    for (const shoppingItem of ingredientsToShoppingItems(item)) {
      if (!next.some((current) => current.id === shoppingItem.id))
        next.push(shoppingItem);
    }
    storeShoppingList(next);
    setShoppingStatus("Added");
  };
  return (
    <>
      {cooking && (
        <CookingMode
          recipe={item}
          onClose={() => setCooking(false)}
          onDone={() => {
            setCooking(false);
            navigate("/");
          }}
        />
      )}
      <Header count={favorites.size} theme={theme} toggleTheme={toggleTheme} />
      <main className="detail">
        <button className="back" onClick={() => navigate(-1)}>
          <ArrowLeft size={17} /> Back to recipes
        </button>
        <section className="detail-hero">
          <div className="detail-image">
            <img
              src={item.image}
              alt={item.name}
              decoding="async"
              fetchPriority="high"
            />
            <span>{item.cuisine} cuisine</span>
          </div>
          <div className="detail-copy">
            <p className="kicker">
              <Sparkles size={14} /> A recipe worth sharing
            </p>
            <h1>{item.name}</h1>
            <p className="detail-lede">
              A {item.difficulty.toLowerCase()} {item.cuisine.toLowerCase()}{" "}
              recipe made for sharing, gathering, and coming back for seconds.
            </p>
            <div className="detail-actions">
              <FavoriteButton
                recipe={item}
                active={favorites.has(item.id)}
                toggle={toggle}
                large
              />
              <button
                className={`secondary-action share-action${shareStatus ? " is-complete" : ""}`}
                onClick={() => void shareRecipe()}
              >
                <Share2 size={17} /> {shareStatus || "Share"}
              </button>
              <button
                className="secondary-action cook-action"
                onClick={() => setCooking(true)}
              >
                <Maximize2 size={17} /> Cook mode
              </button>
              <span>
                <Star size={18} fill="currentColor" /> {item.rating.toFixed(1)}{" "}
                <small>{item.reviewCount} reviews</small>
              </span>
            </div>
            <div className="facts">
              <div>
                <Timer />
                <span>Total time</span>
                <strong>{totalTime} min</strong>
              </div>
              <div>
                <Clock3 />
                <span>Prep</span>
                <strong>{item.prepTimeMinutes} min</strong>
              </div>
              <div>
                <Clock3 />
                <span>Cook</span>
                <strong>{item.cookTimeMinutes} min</strong>
              </div>
              <div>
                <Users />
                <span>Servings</span>
                <strong>{item.servings}</strong>
              </div>
              <div>
                <ChefHat />
                <span>Difficulty</span>
                <strong>{item.difficulty}</strong>
              </div>
            </div>
          </div>
        </section>
        <section className="recipe-content">
          <div>
            <p className="section-label">WHAT YOU’LL NEED</p>
            <h2>Ingredients</h2>
            <p className="content-intro">
              Everything to have ready before you begin.
            </p>
            <button className="add-shopping" onClick={addToShoppingList}>
              <ShoppingBasket size={16} />{" "}
              {shoppingStatus || "Add ingredients to shopping list"}
            </button>
            <div className="serving-control" aria-label="Adjust servings">
              <span>Servings</span>
              <button
                aria-label="Decrease servings"
                disabled={servings <= 1}
                onClick={() => setServings((value) => Math.max(1, value - 1))}
              >
                <Minus size={15} />
              </button>
              <strong>{servings}</strong>
              <button
                aria-label="Increase servings"
                disabled={servings >= 24}
                onClick={() => setServings((value) => Math.min(24, value + 1))}
              >
                <Plus size={15} />
              </button>
            </div>
            <ul className="ingredients">
              {item.ingredients.map((ingredient) => (
                <li key={ingredient}>
                  <span />
                  {scaleIngredient(ingredient, servings / item.servings)}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="section-label">THE METHOD</p>
            <h2>Instructions</h2>
            <p className="content-intro">
              Take it one step at a time. Good cooking is never a race.
            </p>
            <ol className="instructions">
              {item.instructions.map((instruction, index) => (
                <li key={instruction}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <p>{instruction}</p>
                </li>
              ))}
            </ol>
          </div>
          <aside>
            <span>Per serving</span>
            <strong>{item.caloriesPerServing}</strong>
            <p>calories</p>
            <hr />
            <small>{item.tags.join(" · ")}</small>
          </aside>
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

function ShoppingPage({
  count,
  theme,
  toggleTheme,
}: { count: number } & ThemeProps) {
  const [items, setItems] = useState<ShoppingItem[]>(readShoppingList);
  const [draft, setDraft] = useState("");
  const updateItems = (next: ShoppingItem[]) =>
    setItems(storeShoppingList(next));
  const addCustom = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    updateItems([
      ...items,
      {
        id: `custom-${Date.now()}`,
        text: draft.trim(),
        recipeName: "Other",
        checked: false,
      },
    ]);
    setDraft("");
  };
  const groups = Object.entries(
    items.reduce<Record<string, ShoppingItem[]>>(
      (all, item) => ({
        ...all,
        [item.recipeName]: [...(all[item.recipeName] ?? []), item],
      }),
      {},
    ),
  );
  return (
    <>
      <Header count={count} theme={theme} toggleTheme={toggleTheme} />
      <main className="utility-page">
        <Link className="back" to="/">
          <ArrowLeft size={17} /> Back to recipes
        </Link>
        <section className="utility-panel">
          <div className="utility-title">
            <div>
              <p className="section-label">PLAN YOUR SHOP</p>
              <h1>Shopping list</h1>
              <p>Ingredients from every recipe, together in one place.</p>
            </div>
            {items.some((item) => item.checked) && (
              <button
                onClick={() =>
                  updateItems(items.filter((item) => !item.checked))
                }
              >
                Clear checked
              </button>
            )}
          </div>
          <form className="quick-add" onSubmit={addCustom}>
            <input
              aria-label="Add shopping item"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Add another item…"
            />
            <button className="primary">Add</button>
          </form>
          {items.length === 0 ? (
            <div className="state">
              <div className="state-icon">
                <ShoppingBasket />
              </div>
              <h2>Your list is ready.</h2>
              <p>Add ingredients from any recipe, or type an item above.</p>
            </div>
          ) : (
            <div className="shopping-groups">
              {groups.map(([group, groupItems]) => (
                <section key={group}>
                  <h2>{group}</h2>
                  {groupItems?.map((item) => (
                    <label
                      className={item.checked ? "checked" : ""}
                      key={item.id}
                    >
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() =>
                          updateItems(
                            items.map((current) =>
                              current.id === item.id
                                ? { ...current, checked: !current.checked }
                                : current,
                            ),
                          )
                        }
                      />
                      <span>{item.text}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${item.text}`}
                        onClick={() =>
                          updateItems(
                            items.filter((current) => current.id !== item.id),
                          )
                        }
                      >
                        <X size={15} />
                      </button>
                    </label>
                  ))}
                </section>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}

function CollectionsPage({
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

function AppContent() {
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
            <Home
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
            <Detail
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
export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppContent />
    </BrowserRouter>
  );
}
