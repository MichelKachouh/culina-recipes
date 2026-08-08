import { useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, Camera, ChefHat, ChevronDown, Clock3, Heart, Leaf, ListChecks, Moon, ShoppingBasket, SlidersHorizontal, Star, Sun, Users, UtensilsCrossed, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { prefetchRecipe } from '../api'
import { ChefContext } from '../app/ChefContext'
import { dietOptions } from '../domain/dietary'
import type { DietaryKey } from '../features'
import type { Recipe } from '../types'

export type FavoriteHandler = (recipe: Recipe) => void;
export type ThemeProps = { theme: "light" | "dark"; toggleTheme: () => void };
function chefInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toLocaleUpperCase();
}

export function Brand() {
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

export function Header({ count, theme, toggleTheme }: { count: number } & ThemeProps) {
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

export function WelcomeDialog({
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

export function FavoriteButton({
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

export function RecipeCard({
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

export function Skeletons() {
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
export function ErrorState({ retry }: { retry: () => void }) {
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

export function TagFilter({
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

export function ChoiceMenu({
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

export function DietaryFilter({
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
