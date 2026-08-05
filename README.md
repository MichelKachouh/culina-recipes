# Recipe Explorer

Recipe Explorer is a polished recipe browser built with React, TypeScript, and the free [DummyJSON Recipes API](https://dummyjson.com/docs/recipes). Browse the collection, search, filter by tag, sort, save favorites, and open a full cooking view.

**Live app:** https://michelkachouh.github.io/Recipe-Explorer/

**Source:** https://github.com/MichelKachouh/Recipe-Explorer

## Feature and requirement coverage

| Requirement | Implementation | Status |
| --- | --- | --- |
| Responsive list | Three-column recipe grid becomes two columns on tablets and one column on phones. Cards show image, name, cuisine, rating, and cook time. | Complete |
| Pagination | Previous and Next controls request 12 items at a time using `limit` and `skip`. Disabled boundaries prevent invalid pages. | Complete |
| Search | Submitting the search field uses `/recipes/search?q=…`. Starting or clearing a search resets the page to one. | Complete |
| Tag filter | Options come from `/recipes/tags`; selection uses `/recipes/tag/{tag}` and resets pagination. | Complete |
| Recipe detail | Every card opens a dedicated `/recipe/:id` route with image, ingredients, method, prep/cook time, serving count, difficulty, rating, and calories. | Complete |
| UI states | Collection and detail requests have shaped skeletons, retryable errors, and contextual empty states for searches, tags, and favorites. | Complete |
| TypeScript | Recipe payloads, list responses, sort keys, hook results, and component props are typed. There is no `any` in the application source. | Complete |
| Responsive/accessibility basics | Images have descriptive alt text; controls use native interactive elements; focus is visible; controls have accessible labels; reduced-motion preferences are honored. | Complete |
| Visual design | Fully custom editorial visual system, responsive spacing, hover/focus states, image motion, and skeleton shimmer treatment. | Complete |
| Sorting | Name, rating, and cook-time sorting is sent to DummyJSON and composes with search, tags, and pagination. Sort changes reset pagination. | Complete |
| Favorites | Card and detail hearts persist IDs in `localStorage`; the Saved view retrieves all saved recipes and supports sorting. | Complete |
| Personal greeting | First-time visitors choose a chef name in an accessible welcome dialog; the normalized name persists locally and appears in an editable header greeting. | Complete |
| URL state (stretch) | Search, tag, sort, page, and favorites-only mode are represented in the query string and survive refresh/back/forward navigation. | Complete |
| Light/dark theme (stretch) | Starts from the operating-system preference, provides an accessible toggle, and persists the user’s explicit choice. Both palettes pass the automated accessibility audit. | Complete |
| Component tests (stretch) | Nine focused tests cover URL transitions, API composition, cancellation, favorites, malformed storage, theme precedence, and chef-name persistence. | Complete |
| Deployment (stretch) | GitHub Actions builds, tests, and publishes the app to GitHub Pages with a single-page application fallback. | Complete |

### Interaction rules

- Search and tag filtering are mutually exclusive because DummyJSON does not provide a combined search-and-tag endpoint. Starting a search clears the selected tag, and selecting a tag clears the search.
- Search, tag, and sort changes return to page one. Browser back and forward restore the prior query-string state.
- Name sorts ascending; rating and cook time sort descending.
- Favorite IDs are device-local. The Saved view fetches each stored ID so saved recipes from different collection pages appear together.
- Request cleanup uses `AbortController`. In React development mode, Strict Mode intentionally starts and cancels an initial request before repeating it; the production build does not perform that development-only cycle.
- Successful API responses are cached in memory for the session. Card hover and keyboard focus prefetch the corresponding detail payload.
- Theme selection defaults to `prefers-color-scheme`, then persists an explicit selection under `recipe-explorer-theme`.
- The first-visit chef name is trimmed, safely rendered by React, capitalized for the greeting, and persisted under `recipe-explorer-chef-name`; clicking the greeting reopens the editor.

## Run locally

Requires a current Node.js release (Node 20.19+ or 22.12+ is recommended by Vite).

```bash
npm install
npm run dev
```

Use `npm run build` for a production build and `npm run lint` for static checks.

Run `npm test` for the focused Vitest suite. Install Playwright Chromium once with `npx playwright install chromium`, then use `npm run test:e2e` for the desktop/mobile accessibility and network suite.

## Design direction

Recipe Explorer is styled like a contemporary independent food journal: warm cream paper, deep herb green, small terracotta accents, editorial serif headlines, and generous photography. The circular kitchen note and numbered section labels create a magazine-like rhythm. Cards use quiet elevation and image movement, while controls stay compact and tactile. The layout shifts from a three-column collection to a single, comfortably thumb-sized mobile feed. Loading screens retain that rhythm with shaped skeleton cards instead of a spinner.

## Key decisions and trade-offs

- **Dedicated detail routes.** A URL such as `/recipe/12` is linkable, refreshable, and gives instructions enough room to breathe. This is more useful than a modal for a recipe someone may keep open while cooking.
- **URL-backed collection state.** Search, tag, sort, page, and the favorites view live in query parameters, so refresh and browser back/forward preserve context.
- **Small dependency surface.** React Router handles navigation and URL state; Lucide supplies consistent accessible visual symbols. Data fetching and local persistence remain small typed hooks rather than adding a server-state library for this app's modest needs.
- **Server-side composition.** Search/tag endpoints receive pagination and sorting parameters. Search takes precedence over tag because DummyJSON does not expose a combined search-and-tag endpoint; the UI clears the inactive constraint to make that limitation explicit.
- **Favorites are device-local and offline-friendly.** IDs and complete recipe records are stored in `localStorage`. The saved view uses those cached records when the API is unreachable and hydrates legacy ID-only favorites when online. For cross-device sync, I would move this state behind a user account and backend.
- **Typography.** DM Sans and DM Serif Display are bundled from Fontsource. No live Google Fonts request is required, improving privacy, reliability, and offline presentation.
- **Caching and prefetch.** Successful payloads use a small in-memory URL cache. Recipe cards prefetch their detail payload on pointer hover or keyboard focus without adding a larger server-state dependency.
- **Theme.** Light and dark palettes share semantic color tokens. System preference provides the initial value, an explicit choice persists locally, and both modes were checked with axe-core at desktop and phone widths.

All API payloads, component props, and sort options are explicitly typed. Fetches use abort signals to prevent stale updates, and every data surface has skeleton loading, retryable error, and empty states. Controls are native keyboard-accessible elements with visible focus treatment; motion is reduced when the user requests it.

## Architecture

The app intentionally stays small and direct:

- `src/api.ts` owns the DummyJSON base URL, typed request helper, and list/detail/tag request composition.
- `src/types.ts` describes recipe payloads and supported sort keys.
- `src/hooks.ts` contains abortable request state and persistent favorite behavior.
- `src/preferences.ts` owns favorite recipe persistence and system-aware theme selection.
- `src/urlState.ts` owns deterministic collection query-string transitions.
- `src/App.tsx` contains routing and the product components: header, cards, collection controls, UI states, list view, and detail view.
- `src/App.css` defines the product-specific visual system and responsive layouts; `src/index.css` provides global defaults and focus behavior.

React Router was the only structural addition. A larger product would split the views and components into feature folders and use a query cache, but that extra indirection was unnecessary for this scope.

## API behavior

| Action | Endpoint pattern |
| --- | --- |
| Browse | `/recipes?limit=12&skip={offset}&sortBy={key}&order={order}` |
| Search | `/recipes/search?q={query}&limit=12&skip={offset}&sortBy={key}&order={order}` |
| Filter | `/recipes/tag/{tag}?limit=12&skip={offset}&sortBy={key}&order={order}` |
| Tags | `/recipes/tags` |
| Detail/favorite hydration | `/recipes/{id}` |

Non-successful HTTP responses are converted into errors instead of being treated as valid JSON. Each active request receives an abort signal, and retry creates a new request boundary.

## Accessibility and responsive behavior

- Semantic links, buttons, forms, inputs, selects, headings, lists, and navigation landmarks are used throughout.
- Favorite controls communicate their recipe name and selected state with `aria-label` and `aria-pressed`.
- Search, tag, sort, collection heading, loading grid, and pagination expose accessible names.
- All content images use the recipe name as alternative text.
- Keyboard focus uses a high-contrast terracotta outline instead of relying on browser defaults.
- The layout targets desktop, tablet (`900px`), and phone (`620px`) widths.
- `prefers-reduced-motion` reduces animation and transition durations.

Card favorite buttons and card navigation links are separate interactive elements, avoiding nested controls and producing clearer semantics for assistive technology.

## Loading, failure, and empty-state behavior

- Initial collection and recipe-detail requests show content-shaped skeletons.
- Network and HTTP failures show a plain-language message with a **Try again** action.
- Empty searches and tag results offer a filter-reset action.
- An empty Saved view explains how to add the first favorite.
- Navigating or changing controls aborts stale in-flight requests so an older response cannot replace newer state.

The error path is exercised end to end: browser tests abort API traffic, verify the alert and retry action, restore traffic, and confirm recovery. A separate throttled-response test confirms the skeleton remains visible while data is delayed.

## Verification performed

- `npm run build` passes TypeScript compilation and Vite's production bundle.
- `npm run lint` passes with no reported issues.
- `npm test` passes 9 focused tests covering URL state, API composition, request cancellation, favorite/offline persistence, malformed storage recovery, theme precedence, and chef-name normalization.
- `npm run test:e2e` passes 18 deterministic Playwright checks across desktop Chromium and a Pixel 5 viewport, including the first-visit greeting and refresh persistence. Normal API responses are intercepted with representative DummyJSON-shaped fixtures so the suite is reliable even when the free API is unavailable; separate tests still exercise disconnected and throttled networks.
- axe-core reports no detectable violations for either light or dark collection views at both tested viewport sizes.
- Adverse-network checks cover an aborted request with successful retry, a delayed response with visible skeletons, and cached favorites while recipe requests are unavailable.
- Direct DummyJSON probes confirmed a 12-item page at `skip=12`, pizza search results, and Italian-tag results composed with ascending name sorting.
- Source inspection confirmed no `any`, responsive breakpoints, descriptive image text, focus styling, local persistence, and all loading/error/empty render paths.
- The Git working tree was clean and the local `main` branch matched GitHub after publication.

### Manual acceptance checklist

1. Check the collection at desktop and approximately 375px phone width.
2. Move between pages, then search and confirm the page returns to one.
3. Select a tag, change each sorting option, and use browser back/forward.
4. Open a recipe and confirm every required detail field.
5. Save from both a card and the detail page, refresh, and inspect the Saved view.
6. Disable the network during a fresh request, restore it, and use **Try again** (also automated in Playwright).
7. Tab through the header, controls, cards, favorites, pagination, and detail actions.

## What I would build next

- Add account-based cross-device favorite synchronization.
- Add ingredient-based meal planning and a consolidated shopping list.
- Add internationalized recipe copy and right-to-left layout coverage.
- Add image optimization and responsive source sets for slower mobile connections.

## Tools used

- Vite, React, and TypeScript for the application foundation.
- React Router for dedicated recipe routes and query-string state.
- Lucide React for the icon system.
- Fontsource for self-hosted DM Sans and DM Serif Display files.
- Vitest and Testing Library for focused state and lifecycle coverage.
- Playwright and axe-core for desktop/mobile interaction, accessibility, and adverse-network checks.
- DummyJSON for recipe data and photography.
- OpenAI Codex was used as an implementation partner for project scaffolding, architecture, UI styling, error-state design, documentation, and build/lint verification. The generated work was checked through TypeScript compilation and the project's linter.

## Available scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Type-check and create a production bundle |
| `npm run lint` | Run Oxlint |
| `npm test` | Run focused unit/component tests |
| `npm run test:e2e` | Run desktop/mobile accessibility and network acceptance tests |
| `npm run preview` | Preview the production bundle locally |
