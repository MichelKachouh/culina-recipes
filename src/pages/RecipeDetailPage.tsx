import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ChefHat, Clock3, Maximize2, Minus, Plus, Share2, ShoppingBasket, Sparkles, Star, Timer, Users, X } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { getRecipe } from '../api'
import { scaleIngredient } from '../features'
import { recordRecentRecipe } from '../features/history/historyRepository'
import { ingredientsToShoppingItems, readShoppingList, storeShoppingList } from '../features/shopping/shoppingRepository'
import { useFetch } from '../hooks'
import type { Recipe } from '../types'
import { Brand, ErrorState, FavoriteButton, Header, Skeletons, type FavoriteHandler, type ThemeProps } from '../components/ui'

export function CookingMode({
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

export function RecipeDetailPage({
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
