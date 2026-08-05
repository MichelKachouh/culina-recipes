import { createContext, useContext, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Bookmark, ChefHat, Clock3, Heart, Moon, Search, SlidersHorizontal, Star, Sun, Users, UtensilsCrossed, X } from 'lucide-react'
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
  return <Link className="brand" to="/" aria-label="Recipe Explorer home"><span className="brand-mark"><UtensilsCrossed size={18}/></span><span>RECIPE EXPLORER</span></Link>
}

function Header({ count, theme, toggleTheme }: { count: number } & ThemeProps) {
  const { chefName, editChefName } = useContext(ChefContext)
  return <header><Brand/><div className="header-actions">{chefName && <button className="chef-greeting" onClick={editChefName} aria-label={`Hi ${chefName}. Change your name`}>Hi {chefName}</button>}<button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>{theme === 'light' ? <Moon size={17}/> : <Sun size={17}/>}</button><Link className="saved-link" to="/?favorites=true" aria-label={`Saved recipes${count ? `, ${count} saved` : ''}`}><Heart size={17}/><span>Saved</span>{count > 0 && <b>{count}</b>}</Link></div></header>
}

function WelcomeDialog({ initialName, onSave }: { initialName: string; onSave: (name: string) => void }) {
  const [name, setName] = useState(initialName)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { input.current?.focus() }, [])
  const submit = (event: FormEvent) => { event.preventDefault(); if (name.trim()) onSave(name) }
  return <div className="welcome-backdrop"><section className="welcome-dialog" role="dialog" aria-modal="true" aria-labelledby="welcome-title"><span className="welcome-icon"><ChefHat/></span><p className="section-number">WELCOME TO THE KITCHEN</p><h2 id="welcome-title">Hello chef, what should we call you?</h2><p>Tell us your name and we’ll make this recipe book feel like yours.</p><form onSubmit={submit}><label htmlFor="chef-name">Your name</label><input ref={input} id="chef-name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="e.g. Michel" maxLength={40}/><button className="primary" disabled={!name.trim()}>Let’s cook</button></form></section></div>
}

function FavoriteButton({ recipe, active, toggle, large = false }: { recipe: Recipe; active: boolean; toggle: FavoriteHandler; large?: boolean }) {
  return <button className={`heart ${active ? 'active' : ''} ${large ? 'heart-large' : ''}`} onClick={(event) => { event.preventDefault(); toggle(recipe) }} aria-label={`${active ? 'Remove' : 'Save'} ${recipe.name}`} aria-pressed={active}><Heart size={large ? 20 : 18} fill={active ? 'currentColor' : 'none'}/>{large && <span>{active ? 'Saved' : 'Save recipe'}</span>}</button>
}

function RecipeCard({ recipe, active, toggle }: { recipe: Recipe; active: boolean; toggle: FavoriteHandler }) {
  return <article className="card" onMouseEnter={() => prefetchRecipe(recipe.id)} onFocus={() => prefetchRecipe(recipe.id)}><div className="card-image"><Link to={`/recipe/${recipe.id}`} aria-label={`View ${recipe.name}`}><img src={recipe.image} alt={recipe.name}/><span className="cuisine">{recipe.cuisine}</span></Link><FavoriteButton recipe={recipe} active={active} toggle={toggle}/></div><Link to={`/recipe/${recipe.id}`} className="card-link"><div className="card-body"><p className="eyebrow">{recipe.tags[0] ?? recipe.mealType[0]}</p><h2>{recipe.name}</h2><div className="meta"><span><Star size={15} fill="currentColor"/> {recipe.rating.toFixed(1)}</span><i/><span><Clock3 size={15}/> {recipe.cookTimeMinutes} min</span></div></div></Link></article>
}

function Skeletons() { return <div className="grid" aria-label="Loading recipes" aria-live="polite">{Array.from({ length: 8 }, (_, i) => <div className="card skeleton" key={i}><div className="skeleton-image"/><div className="card-body"><span/><strong/><small/></div></div>)}</div> }
function ErrorState({ retry }: { retry: () => void }) { return <div className="state" role="alert"><div className="state-icon">!</div><h2>We lost the recipe card.</h2><p>Check your connection and we’ll try the kitchen again.</p><button className="primary" onClick={retry}>Try again</button></div> }

function TagFilter({ tags, value, onChange }: { tags: string[]; value: string; onChange: (tag: string) => void }) {
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => { if (!container.current?.contains(event.target as Node)) setOpen(false) }
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => { document.removeEventListener('pointerdown', closeOutside); document.removeEventListener('keydown', closeOnEscape) }
  }, [])
  const choose = (tag: string) => { onChange(tag); setOpen(false) }
  return <div className="filter-menu" ref={container}><button type="button" className="filter-trigger" aria-label="Filter by tag" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((current) => !current)}><SlidersHorizontal size={17}/><span>{value || 'All categories'}</span><span className={`filter-chevron ${open ? 'open' : ''}`} aria-hidden="true">⌄</span></button>{open && <div className="filter-popover"><div className="filter-scroll" role="listbox" aria-label="Recipe tags"><button type="button" role="option" aria-selected={!value} className={!value ? 'selected' : ''} onClick={() => choose('')}>All categories</button>{tags.map((tag) => <button type="button" role="option" aria-selected={value === tag} className={value === tag ? 'selected' : ''} key={tag} onClick={() => choose(tag)}>{tag}</button>)}</div></div>}</div>
}

function Home({ favorites, cachedFavorites, toggle, theme, toggleTheme }: { favorites: Set<number>; cachedFavorites: Recipe[]; toggle: FavoriteHandler } & ThemeProps) {
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const query = params.get('q') ?? ''
  const tag = params.get('tag') ?? ''
  const sort = (params.get('sort') as SortKey) || 'rating'
  const favoritesOnly = params.get('favorites') === 'true'
  const [draft, setDraft] = useState(query)
  const recipes = useFetch((signal) => getRecipes({ page, query, tag: query ? '' : tag, sort, signal }), [page, query, tag, sort])
  const tags = useFetch((signal) => getTags(signal), [])
  const saved = useFetch(async (signal) => {
    const cachedIds = new Set(cachedFavorites.map((recipe) => recipe.id))
    const missing = [...favorites].filter((id) => !cachedIds.has(id))
    const fetched = await Promise.all(missing.map((id) => getRecipe(String(id), signal).catch(() => null)))
    return [...cachedFavorites, ...fetched.filter((item): item is Recipe => item !== null)]
      .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : b[sort] - a[sort])
  }, [[...favorites].join(','), sort])
  const update = (values: Record<string, string>) => setParams(updateCollectionParams(params, values))
  const visible = useMemo(() => favoritesOnly ? (saved.data ?? []) : recipes.data?.recipes ?? [], [favoritesOnly, recipes.data, saved.data])
  const submit = (event: FormEvent) => { event.preventDefault(); update({ q: draft.trim(), page: '', tag: '' }) }
  const totalPages = Math.max(1, Math.ceil((recipes.data?.total ?? 0) / 12))

  return <><Header count={favorites.size} theme={theme} toggleTheme={toggleTheme}/><main><section className="hero"><div><p className="kicker"><span/> Recipes worth keeping</p><h1>Cook something<br/><em>wonderful.</em></h1><p className="intro">A hand-picked collection for slow Sundays, quick Tuesdays, and every good meal in between.</p></div><div className="hero-note"><ChefHat/><span>Explore <strong>{recipes.data?.total ?? '—'}</strong> kitchen-tested recipes</span></div></section>
    <section className="explore" aria-labelledby="explore-heading"><div className="section-heading"><div><p className="section-number">01 — THE COLLECTION</p><h2 id="explore-heading">Find your next favorite</h2></div>{favoritesOnly && <button className="clear-saved" onClick={() => update({ favorites: '', page: '' })}><X size={16}/> Show all recipes</button>}</div>
      <div className="toolbar"><form className="search" onSubmit={submit}><Search size={19}/><input type="search" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Search by dish or ingredient…" aria-label="Search recipes"/>{draft && <button type="button" onClick={() => { setDraft(''); update({ q: '', page: '' }) }} aria-label="Clear search"><X size={16}/></button>}</form><TagFilter tags={tags.data ?? []} value={tag} onChange={(nextTag) => update({ tag: nextTag, q: '', page: '' })}/><div className="select-wrap"><select value={sort} onChange={(event) => update({ sort: event.target.value, page: '' })} aria-label="Sort recipes"><option value="rating">Top rated</option><option value="name">Name A–Z</option><option value="cookTimeMinutes">Cook time</option></select></div></div>
      <div className="results-row"><p>{favoritesOnly ? `${visible.length} saved recipes` : query ? `Results for “${query}”` : tag ? `${tag} recipes` : 'All recipes'}</p>{recipes.data && !favoritesOnly && <span>{recipes.data.total} recipes</span>}</div>
      {(favoritesOnly ? saved.loading : recipes.loading) ? <Skeletons/> : (favoritesOnly ? saved.error : recipes.error) ? <ErrorState retry={favoritesOnly ? saved.retry : recipes.retry}/> : visible.length === 0 ? <div className="state"><div className="state-icon"><Bookmark/></div><h2>{favoritesOnly ? 'Nothing saved here yet.' : 'No recipes found.'}</h2><p>{favoritesOnly ? 'Tap the heart on a recipe and it’ll wait for you here.' : 'Try a different search or clear your filters.'}</p>{(query || tag || favoritesOnly) && <button className="primary" onClick={() => { setDraft(''); setParams({}) }}>Clear filters</button>}</div> : <div className="grid">{visible.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} active={favorites.has(recipe.id)} toggle={toggle}/>)}</div>}
      {!recipes.loading && !recipes.error && !favoritesOnly && totalPages > 1 && <nav className="pagination" aria-label="Recipe pages"><button disabled={page === 1} onClick={() => update({ page: String(page - 1) })}><ArrowLeft size={17}/> Previous</button><span>Page <strong>{page}</strong> of {totalPages}</span><button disabled={page >= totalPages} onClick={() => update({ page: String(page + 1) })}>Next <ArrowRight size={17}/></button></nav>}
    </section></main><footer><Brand/><p>Made for curious cooks.</p><span>Recipes via DummyJSON</span></footer></>
}

function Detail({ favorites, toggle, theme, toggleTheme }: { favorites: Set<number>; toggle: FavoriteHandler } & ThemeProps) {
  const { id = '' } = useParams(); const navigate = useNavigate()
  const recipe = useFetch((signal) => getRecipe(id, signal), [id])
  useEffect(() => { window.scrollTo(0, 0) }, [id])
  if (recipe.loading) return <><Header count={favorites.size} theme={theme} toggleTheme={toggleTheme}/><main className="detail-loading"><Skeletons/></main></>
  if (recipe.error || !recipe.data) return <><Header count={favorites.size} theme={theme} toggleTheme={toggleTheme}/><main><ErrorState retry={recipe.retry}/></main></>
  const item = recipe.data
  return <><Header count={favorites.size} theme={theme} toggleTheme={toggleTheme}/><main className="detail"><button className="back" onClick={() => navigate(-1)}><ArrowLeft size={17}/> Back to recipes</button><section className="detail-hero"><div className="detail-image"><img src={item.image} alt={item.name}/></div><div className="detail-copy"><p className="kicker"><span/> {item.cuisine} cuisine</p><h1>{item.name}</h1><p className="detail-lede">A beautiful {item.difficulty.toLowerCase()} recipe made for sharing, gathering, and coming back for seconds.</p><div className="detail-actions"><FavoriteButton recipe={item} active={favorites.has(item.id)} toggle={toggle} large/><span><Star size={18} fill="currentColor"/> {item.rating.toFixed(1)} <small>({item.reviewCount} reviews)</small></span></div><div className="facts"><div><Clock3/><span>Prep</span><strong>{item.prepTimeMinutes} min</strong></div><div><ChefHat/><span>Cook</span><strong>{item.cookTimeMinutes} min</strong></div><div><Users/><span>Serves</span><strong>{item.servings}</strong></div><div><UtensilsCrossed/><span>Difficulty</span><strong>{item.difficulty}</strong></div></div></div></section><section className="recipe-content"><div><p className="section-number">02 — WHAT YOU’LL NEED</p><h2>Ingredients</h2><ul className="ingredients">{item.ingredients.map((ingredient) => <li key={ingredient}><span/>{ingredient}</li>)}</ul></div><div><p className="section-number">03 — THE METHOD</p><h2>Instructions</h2><ol className="instructions">{item.instructions.map((instruction, index) => <li key={instruction}><span>{String(index + 1).padStart(2, '0')}</span><p>{instruction}</p></li>)}</ol></div><aside><span>Per serving</span><strong>{item.caloriesPerServing}</strong><p>calories</p><hr/><small>{item.tags.join(' · ')}</small></aside></section></main><footer><Brand/><p>Made for curious cooks.</p><span>Recipes via DummyJSON</span></footer></>
}

function AppContent() {
  const { favorites, savedRecipes, toggle } = useFavorites()
  const { theme, toggleTheme } = useTheme()
  const { chefName, saveChefName } = useChefName()
  const [editingName, setEditingName] = useState(!chefName)
  const chef = { chefName, editChefName: () => setEditingName(true) }
  return <ChefContext.Provider value={chef}>{editingName && <WelcomeDialog initialName={chefName} onSave={(name) => { saveChefName(name); setEditingName(false) }}/>}<Routes><Route path="/" element={<Home favorites={favorites} cachedFavorites={savedRecipes} toggle={toggle} theme={theme} toggleTheme={toggleTheme}/>}/><Route path="/recipe/:id" element={<Detail favorites={favorites} toggle={toggle} theme={theme} toggleTheme={toggleTheme}/>}/></Routes></ChefContext.Provider>
}
export default function App() { return <BrowserRouter basename={import.meta.env.BASE_URL}><AppContent/></BrowserRouter> }
