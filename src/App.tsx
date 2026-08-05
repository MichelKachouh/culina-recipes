import { createContext, useContext, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Bookmark, ChefHat, ChevronDown, Clock3, Heart, Moon, Search, SlidersHorizontal, Sparkles, Star, Sun, Timer, Users, UtensilsCrossed, X } from 'lucide-react'
import { BrowserRouter, Link, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getRecipe, getRecipes, getTags, prefetchRecipe } from './api'
import { useChefName, useFavorites, useFetch, useTheme } from './hooks'
import type { Recipe, SortKey } from './types'
import { updateCollectionParams } from './urlState'
import './App.css'

type FavoriteHandler = (recipe: Recipe) => void
type ThemeProps = { theme: 'light' | 'dark'; toggleTheme: () => void }
type ChefProps = { chefName: string; editChefName: () => void }
const ChefContext = createContext<ChefProps>({ chefName: '', editChefName: () => undefined })

function Brand() {
  return <Link className="brand" to="/" aria-label="Recipe Explorer home"><span className="brand-mark"><UtensilsCrossed size={18}/></span><span><strong>Recipe</strong><small>Explorer</small></span></Link>
}

function Header({ count, theme, toggleTheme }: { count: number } & ThemeProps) {
  const { chefName, editChefName } = useContext(ChefContext)
  return <header className="site-header"><Brand/><nav className="header-actions" aria-label="Personal controls">{chefName && <button className="chef-greeting" onClick={editChefName} aria-label={`Hi ${chefName}. Change your name`}><span className="avatar">{chefName.charAt(0)}</span><span>Hi, {chefName}</span></button>}<button className="icon-button" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>{theme === 'light' ? <Moon size={18}/> : <Sun size={18}/>}</button><Link className="saved-link" to="/?favorites=true" aria-label={`Saved recipes${count ? `, ${count} saved` : ''}`}><Heart size={18}/><span>Saved</span>{count > 0 && <b>{count}</b>}</Link></nav></header>
}

function WelcomeDialog({ initialName, onSave }: { initialName: string; onSave: (name: string) => void }) {
  const [name, setName] = useState(initialName)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { input.current?.focus() }, [])
  const submit = (event: FormEvent) => { event.preventDefault(); if (name.trim()) onSave(name) }
  return <div className="welcome-backdrop"><section className="welcome-dialog" role="dialog" aria-modal="true" aria-labelledby="welcome-title"><span className="welcome-icon"><ChefHat/></span><p className="section-label">YOUR PERSONAL RECIPE BOOK</p><h2 id="welcome-title">Hello chef, what should we call you?</h2><p>Save dishes you love and make this kitchen feel like your own.</p><form onSubmit={submit}><label htmlFor="chef-name">Your name</label><input ref={input} id="chef-name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="e.g. Michel" maxLength={40}/><button className="primary" disabled={!name.trim()}>Let’s cook <ArrowRight size={17}/></button></form><small>Stored only on this device. You can change it anytime.</small></section></div>
}

function FavoriteButton({ recipe, active, toggle, large = false }: { recipe: Recipe; active: boolean; toggle: FavoriteHandler; large?: boolean }) {
  return <button className={`heart ${active ? 'active' : ''} ${large ? 'heart-large' : ''}`} onClick={(event) => { event.preventDefault(); toggle(recipe) }} aria-label={`${active ? 'Remove' : 'Save'} ${recipe.name}`} aria-pressed={active}><Heart size={large ? 19 : 18} fill={active ? 'currentColor' : 'none'}/>{large && <span>{active ? 'Saved to collection' : 'Save recipe'}</span>}</button>
}

function RecipeCard({ recipe, active, toggle }: { recipe: Recipe; active: boolean; toggle: FavoriteHandler }) {
  const totalTime = recipe.prepTimeMinutes + recipe.cookTimeMinutes
  return <article className="card" onMouseEnter={() => prefetchRecipe(recipe.id)} onFocus={() => prefetchRecipe(recipe.id)}><div className="card-image"><Link to={`/recipe/${recipe.id}`} aria-label={`View ${recipe.name}`}><img src={recipe.image} alt={recipe.name} loading="lazy"/><span className="cuisine">{recipe.cuisine}</span></Link><FavoriteButton recipe={recipe} active={active} toggle={toggle}/></div><Link to={`/recipe/${recipe.id}`} className="card-link"><div className="card-body"><div className="card-topline"><p className="eyebrow">{recipe.tags[0] ?? recipe.mealType[0]}</p><span className={`difficulty difficulty-${recipe.difficulty.toLowerCase()}`}>{recipe.difficulty}</span></div><h2>{recipe.name}</h2><div className="meta"><span><Star size={15} fill="currentColor"/> {recipe.rating.toFixed(1)}</span><span><Clock3 size={15}/> {totalTime} min</span><span><Users size={15}/> {recipe.servings}</span></div></div></Link></article>
}

function Skeletons() { return <div className="grid" aria-label="Loading recipes" aria-live="polite">{Array.from({ length: 6 }, (_, i) => <div className="card skeleton" key={i}><div className="skeleton-image"/><div className="card-body"><span/><strong/><small/></div></div>)}</div> }
function ErrorState({ retry }: { retry: () => void }) { return <div className="state" role="alert"><div className="state-icon">!</div><h2>We couldn’t load the recipes.</h2><p>Check your connection, then try opening the kitchen again.</p><button className="primary" onClick={retry}>Try again</button></div> }

function TagFilter({ tags, value, onChange }: { tags: string[]; value: string; onChange: (tag: string) => void }) {
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => { if (!container.current?.contains(event.target as Node)) setOpen(false) }
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', closeOutside); document.addEventListener('keydown', closeOnEscape)
    return () => { document.removeEventListener('pointerdown', closeOutside); document.removeEventListener('keydown', closeOnEscape) }
  }, [])
  const choose = (tag: string) => { onChange(tag); setOpen(false) }
  return <div className="filter-menu" ref={container}><button type="button" className="filter-trigger" aria-label="Filter by tag" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((current) => !current)}><SlidersHorizontal size={17}/><span>{value || 'All categories'}</span><ChevronDown className={open ? 'open' : ''} size={17}/></button>{open && <div className="filter-popover"><p>Browse by category</p><div className="filter-scroll" role="listbox" aria-label="Recipe tags"><button type="button" role="option" aria-selected={!value} className={!value ? 'selected' : ''} onClick={() => choose('')}>All categories</button>{tags.map((tag) => <button type="button" role="option" aria-selected={value === tag} className={value === tag ? 'selected' : ''} key={tag} onClick={() => choose(tag)}>{tag}</button>)}</div></div>}</div>
}

function Home({ favorites, cachedFavorites, toggle, theme, toggleTheme }: { favorites: Set<number>; cachedFavorites: Recipe[]; toggle: FavoriteHandler } & ThemeProps) {
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const query = params.get('q') ?? ''; const tag = params.get('tag') ?? ''
  const sort = (params.get('sort') as SortKey) || 'rating'; const minRating = Number(params.get('rating')) || 0; const favoritesOnly = params.get('favorites') === 'true'
  const [draft, setDraft] = useState(query)
  useEffect(() => setDraft(query), [query])
  const recipes = useFetch((signal) => getRecipes({ page, query, tag: query ? '' : tag, sort, minRating, signal }), [page, query, tag, sort, minRating])
  const tags = useFetch((signal) => getTags(signal), [])
  const saved = useFetch(async (signal) => {
    const cachedIds = new Set(cachedFavorites.map((recipe) => recipe.id)); const missing = [...favorites].filter((id) => !cachedIds.has(id))
    const fetched = await Promise.all(missing.map((id) => getRecipe(String(id), signal).catch(() => null)))
    return [...cachedFavorites, ...fetched.filter((item): item is Recipe => item !== null)].filter((recipe) => recipe.rating >= minRating).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : b[sort] - a[sort])
  }, [[...favorites].join(','), sort, minRating])
  const update = (values: Record<string, string>) => setParams(updateCollectionParams(params, values))
  const visible = useMemo(() => favoritesOnly ? (saved.data ?? []) : recipes.data?.recipes ?? [], [favoritesOnly, recipes.data, saved.data])
  const submit = (event: FormEvent) => { event.preventDefault(); update({ q: draft.trim(), page: '', tag: '' }) }
  const clearAll = () => { setDraft(''); setParams({}) }
  const totalPages = Math.max(1, Math.ceil((recipes.data?.total ?? 0) / 12)); const hasFilters = Boolean(query || tag || minRating || favoritesOnly)

  return <><Header count={favorites.size} theme={theme} toggleTheme={toggleTheme}/><main><section className="hero"><div className="hero-copy"><p className="kicker"><Sparkles size={14}/> Curated for curious cooks</p><h1>Good food starts<br/>with a little <em>wonder.</em></h1><p className="intro">Discover dependable recipes for everyday dinners, weekend projects, and everything delicious in between.</p><a className="hero-cta" href="#collection">Explore the collection <ArrowRight size={17}/></a></div><div className="hero-art" aria-hidden="true"><span className="orbit orbit-one"/><span className="orbit orbit-two"/><div className="hero-note"><ChefHat/><strong>{recipes.data?.total ?? '—'}</strong><span>recipes to discover</span></div><p>COOK · TASTE · SHARE</p></div></section>
    <section className="explore" id="collection" aria-labelledby="explore-heading"><div className="section-heading"><div><p className="section-label">THE COLLECTION</p><h2 id="explore-heading">{favoritesOnly ? 'Your saved recipes' : 'Find your next favorite'}</h2><p>{favoritesOnly ? 'All the dishes you want to return to, kept in one place.' : 'Search by recipe name, browse a category, or sort the full collection.'}</p></div>{hasFilters && <button className="clear-saved" onClick={clearAll}><X size={16}/> Clear all</button>}</div>
      <div className="toolbar"><form className="search" onSubmit={submit} role="search"><Search size={20}/><input type="search" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Search recipes by name…" aria-label="Search recipes"/>{draft && <button type="button" onClick={() => { setDraft(''); update({ q: '', page: '' }) }} aria-label="Clear search"><X size={16}/></button>}<button className="search-submit" type="submit">Search</button></form><TagFilter tags={tags.data ?? []} value={tag} onChange={(nextTag) => update({ tag: nextTag, q: '', page: '' })}/><label className="select-wrap rating-select"><Star size={16} fill="currentColor"/><span className="sr-only">Minimum rating</span><select value={minRating || ''} onChange={(event) => update({ rating: event.target.value, page: '' })} aria-label="Minimum rating"><option value="">Any rating</option><option value="4">4.0 and up</option><option value="4.5">4.5 and up</option><option value="4.8">4.8 and up</option></select><ChevronDown size={17}/></label><label className="select-wrap"><span className="sr-only">Sort recipes</span><select value={sort} onChange={(event) => update({ sort: event.target.value, page: '' })} aria-label="Sort recipes"><option value="rating">Highest rated</option><option value="name">Name A–Z</option><option value="cookTimeMinutes">Cook time</option></select><ChevronDown size={17}/></label></div>
      {hasFilters && <div className="active-filters" aria-label="Active filters">{favoritesOnly && <span>Saved only <button aria-label="Remove saved filter" onClick={() => update({ favorites: '', page: '' })}><X size={13}/></button></span>}{query && <span>Search: {query} <button aria-label="Remove search filter" onClick={() => { setDraft(''); update({ q: '', page: '' }) }}><X size={13}/></button></span>}{tag && <span>{tag} <button aria-label={`Remove ${tag} filter`} onClick={() => update({ tag: '', page: '' })}><X size={13}/></button></span>}{minRating > 0 && <span><Star size={13} fill="currentColor"/> {minRating.toFixed(1)}+ <button aria-label="Remove rating filter" onClick={() => update({ rating: '', page: '' })}><X size={13}/></button></span>}</div>}
      <div className="results-row"><p>{favoritesOnly ? `${visible.length} saved ${visible.length === 1 ? 'recipe' : 'recipes'}` : query ? `Results for “${query}”` : tag ? `${tag} recipes` : 'All recipes'}</p>{recipes.data && !favoritesOnly && <span>{recipes.data.total} recipes · Page {page} of {totalPages}</span>}</div>
      {(favoritesOnly ? saved.loading : recipes.loading) ? <Skeletons/> : (favoritesOnly ? saved.error : recipes.error) ? <ErrorState retry={favoritesOnly ? saved.retry : recipes.retry}/> : visible.length === 0 ? <div className="state"><div className="state-icon"><Bookmark/></div><h2>{favoritesOnly ? 'Your saved list is ready for its first recipe.' : 'No recipes found.'}</h2><p>{favoritesOnly ? 'Use the heart on any recipe to keep it here.' : 'Try a broader name or clear the active filters.'}</p>{hasFilters && <button className="primary" onClick={clearAll}>View all recipes</button>}</div> : <div className="grid">{visible.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} active={favorites.has(recipe.id)} toggle={toggle}/>)}</div>}
      {!recipes.loading && !recipes.error && !favoritesOnly && totalPages > 1 && <nav className="pagination" aria-label="Recipe pages"><button disabled={page === 1} onClick={() => update({ page: String(page - 1) })}><ArrowLeft size={17}/> Previous</button><span><strong>{page}</strong> / {totalPages}</span><button disabled={page >= totalPages} onClick={() => update({ page: String(page + 1) })}>Next <ArrowRight size={17}/></button></nav>}
    </section></main><footer><Brand/><p>Thoughtful recipes for everyday cooks.</p><span>Powered by DummyJSON</span></footer></>
}

function Detail({ favorites, toggle, theme, toggleTheme }: { favorites: Set<number>; toggle: FavoriteHandler } & ThemeProps) {
  const { id = '' } = useParams(); const navigate = useNavigate(); const recipe = useFetch((signal) => getRecipe(id, signal), [id])
  useEffect(() => { window.scrollTo(0, 0) }, [id])
  if (recipe.loading) return <><Header count={favorites.size} theme={theme} toggleTheme={toggleTheme}/><main className="detail-loading"><Skeletons/></main></>
  if (recipe.error || !recipe.data) return <><Header count={favorites.size} theme={theme} toggleTheme={toggleTheme}/><main><ErrorState retry={recipe.retry}/></main></>
  const item = recipe.data; const totalTime = item.prepTimeMinutes + item.cookTimeMinutes
  return <><Header count={favorites.size} theme={theme} toggleTheme={toggleTheme}/><main className="detail"><button className="back" onClick={() => navigate(-1)}><ArrowLeft size={17}/> Back to recipes</button><section className="detail-hero"><div className="detail-image"><img src={item.image} alt={item.name}/><span>{item.cuisine} cuisine</span></div><div className="detail-copy"><p className="kicker"><Sparkles size={14}/> A recipe worth sharing</p><h1>{item.name}</h1><p className="detail-lede">A {item.difficulty.toLowerCase()} {item.cuisine.toLowerCase()} recipe made for sharing, gathering, and coming back for seconds.</p><div className="detail-actions"><FavoriteButton recipe={item} active={favorites.has(item.id)} toggle={toggle} large/><span><Star size={18} fill="currentColor"/> {item.rating.toFixed(1)} <small>{item.reviewCount} reviews</small></span></div><div className="facts"><div><Timer/><span>Total time</span><strong>{totalTime} min</strong></div><div><Clock3/><span>Prep</span><strong>{item.prepTimeMinutes} min</strong></div><div><Clock3/><span>Cook</span><strong>{item.cookTimeMinutes} min</strong></div><div><Users/><span>Servings</span><strong>{item.servings}</strong></div><div><ChefHat/><span>Difficulty</span><strong>{item.difficulty}</strong></div></div></div></section><section className="recipe-content"><div><p className="section-label">WHAT YOU’LL NEED</p><h2>Ingredients</h2><p className="content-intro">Everything to have ready before you begin.</p><ul className="ingredients">{item.ingredients.map((ingredient) => <li key={ingredient}><span/>{ingredient}</li>)}</ul></div><div><p className="section-label">THE METHOD</p><h2>Instructions</h2><p className="content-intro">Take it one step at a time. Good cooking is never a race.</p><ol className="instructions">{item.instructions.map((instruction, index) => <li key={instruction}><span>{String(index + 1).padStart(2, '0')}</span><p>{instruction}</p></li>)}</ol></div><aside><span>Per serving</span><strong>{item.caloriesPerServing}</strong><p>calories</p><hr/><small>{item.tags.join(' · ')}</small></aside></section></main><footer><Brand/><p>Thoughtful recipes for everyday cooks.</p><span>Powered by DummyJSON</span></footer></>
}

function AppContent() {
  const { favorites, savedRecipes, toggle } = useFavorites(); const { theme, toggleTheme } = useTheme(); const { chefName, saveChefName } = useChefName(); const [editingName, setEditingName] = useState(!chefName)
  return <ChefContext.Provider value={{ chefName, editChefName: () => setEditingName(true) }}>{editingName && <WelcomeDialog initialName={chefName} onSave={(name) => { saveChefName(name); setEditingName(false) }}/>}<Routes><Route path="/" element={<Home favorites={favorites} cachedFavorites={savedRecipes} toggle={toggle} theme={theme} toggleTheme={toggleTheme}/>}/><Route path="/recipe/:id" element={<Detail favorites={favorites} toggle={toggle} theme={theme} toggleTheme={toggleTheme}/>}/></Routes></ChefContext.Provider>
}
export default function App() { return <BrowserRouter basename={import.meta.env.BASE_URL}><AppContent/></BrowserRouter> }
