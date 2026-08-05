# Mise

Mise is a polished recipe browser built with React, TypeScript, and the free [DummyJSON Recipes API](https://dummyjson.com/docs/recipes). Browse the collection, search, filter by tag, sort, save favorites, and open a full cooking view.

## Run locally

Requires a current Node.js release (Node 20.19+ or 22.12+ is recommended by Vite).

```bash
npm install
npm run dev
```

Use `npm run build` for a production build and `npm run lint` for static checks.

## Design direction

Mise is styled like a contemporary independent food journal: warm cream paper, deep herb green, small terracotta accents, editorial serif headlines, and generous photography. The circular kitchen note and numbered section labels create a magazine-like rhythm. Cards use quiet elevation and image movement, while controls stay compact and tactile. The layout shifts from a three-column collection to a single, comfortably thumb-sized mobile feed. Loading screens retain that rhythm with shaped skeleton cards instead of a spinner.

## Key decisions and trade-offs

- **Dedicated detail routes.** A URL such as `/recipe/12` is linkable, refreshable, and gives instructions enough room to breathe. This is more useful than a modal for a recipe someone may keep open while cooking.
- **URL-backed collection state.** Search, tag, sort, page, and the favorites view live in query parameters, so refresh and browser back/forward preserve context.
- **Small dependency surface.** React Router handles navigation and URL state; Lucide supplies consistent accessible visual symbols. Data fetching and local persistence remain small typed hooks rather than adding a server-state library for this app's modest needs.
- **Server-side composition.** Search/tag endpoints receive pagination and sorting parameters. Search takes precedence over tag because DummyJSON does not expose a combined search-and-tag endpoint; the UI clears the inactive constraint to make that limitation explicit.
- **Favorites are device-local.** IDs are stored in `localStorage`, as requested. The saved view fetches each saved item so favorites from any page appear together. For a very large collection, I would add a backend endpoint or cache rather than fan out requests.
- **Typography.** Google Fonts are loaded at runtime, with serif and system sans-serif fallbacks. Self-hosting the font files would remove that extra network dependency in a production product.

All API payloads, component props, and sort options are explicitly typed. Fetches use abort signals to prevent stale updates, and every data surface has skeleton loading, retryable error, and empty states. Controls are native keyboard-accessible elements with visible focus treatment; motion is reduced when the user requests it.

## What I would build next

- Add focused tests for URL-state transitions, request cancellation, and favorite persistence.
- Cache requests and prefetch detail pages on card intent.
- Add a system-aware light/dark theme after validating a true dark editorial palette.
- Self-host fonts and add an offline-friendly saved-recipe cache.
- Run a screen-reader pass and automated end-to-end tests against throttled and failed networks.

## Tools used

- Vite, React, and TypeScript for the application foundation.
- React Router for dedicated recipe routes and query-string state.
- Lucide React for the icon system.
- DummyJSON for recipe data and photography.
- OpenAI Codex was used as an implementation partner for project scaffolding, architecture, UI styling, error-state design, documentation, and build/lint verification. The generated work was checked through TypeScript compilation and the project's linter.

## Available scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Type-check and create a production bundle |
| `npm run lint` | Run Oxlint |
| `npm run preview` | Preview the production bundle locally |
