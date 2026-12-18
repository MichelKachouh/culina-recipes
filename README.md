# Culina

**An accessible recipe discovery app with offline favorites and a step-by-step cooking mode.**

**[Live demo](https://culina-recipes.netlify.app/)** · [UX audit report](docs/UX_AUDIT_REPORT.md) · [![CI](https://github.com/MichelKachouh/culina-recipes/actions/workflows/ci.yml/badge.svg)](https://github.com/MichelKachouh/culina-recipes/actions/workflows/ci.yml)

![Culina home page](docs/screenshot.png)

Culina turns a public recipe catalogue into a calm, personal cooking companion. Visitors can search by recipe name, browse categories, sort results, save favorites for offline access, and open a focused step-by-step cooking view. Preferences—including theme, saved recipes, and the chef greeting—persist on the device.

## Product highlights

- Search, multiple meal-category choices, minimum-rating filters, sorting, and pagination compose through shareable URL state.
- Saved recipes persist locally and remain available during network interruptions.
- Every data surface includes purpose-built loading, empty, and retryable error states.
- Responsive layouts are designed for desktop, tablet, and one-handed mobile use.
- Light and dark themes use shared semantic design tokens.
- Keyboard navigation, native controls, visible focus, semantic landmarks, and automated axe checks support accessibility.
- Detail pages include ingredients, instructions, total time, prep and cook time, servings, difficulty, rating, calories, and tags.
- Adjustable servings scale recognizable ingredient quantities, while cooking mode provides focused step navigation and screen-wake support.
- Ingredient and cuisine suggestions, dietary filters, and recently viewed recipes make discovery more personal.
- Shopping lists and named recipe collections persist locally alongside saved recipes.
- Native sharing, responsive image delivery, and installable offline PWA support make Culina useful beyond the browser tab.
- Requests are abortable, successful responses are cached, and recipe details prefetch on card intent.

## Quality snapshot

| Area | Coverage |
| --- | --- |
| Unit and component tests | 17 passing tests across API composition, feature logic, hooks, URL state, and preferences |
| Browser acceptance | 32 scenarios across desktop Chromium and a Pixel 5 viewport |
| Accessibility | Automated axe checks for light mode and the dark-theme filter flow |
| Resilience | Disconnected, retry, delayed response, cached favorites, and malformed storage paths |
| Engineering checks | Strict TypeScript production build and Oxlint |

See the [full audit and acceptance checklist](docs/UX_AUDIT_REPORT.md) for scope, decisions, test evidence, and remaining product opportunities.

## Technology

- React 19, TypeScript, Vite
- React Router
- DummyJSON Recipes API
- Lucide React and self-hosted Fontsource typography
- Vitest, Testing Library, Playwright, axe-core, Oxlint

## Local development

Use Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

The development server prints the local URL. No environment variables are required.

## Validation

```bash
npm run build
npm run lint
npm test
npm run test:e2e
```

Install the Playwright browser once if needed:

```bash
npx playwright install chromium
```

## Architecture

```text
src/
├── app/             Route composition and application context
├── components/      Reusable presentation components
├── domain/          Domain options and rules
├── features/        Feature-owned persistence repositories
├── pages/           Route-level screens and orchestration
├── storage/         Shared serialization primitives
├── App.tsx          Browser-router entry point
├── api.ts           Typed recipe API and request caching
├── hooks.ts         Shared state and request lifecycle hooks
├── preferences.ts   Profile, theme, and favorite preferences
├── types.ts         Recipe API types
└── urlState.ts      Deterministic query-string transitions

e2e/app.spec.ts      Desktop/mobile acceptance and accessibility suite
```

Route screens are isolated so changes to one workflow do not expand the application entry point. Persistent features own their repositories, while shared storage code handles serialization and recovery. The project deliberately keeps its dependency surface small: URL state makes collection views refreshable and shareable, and local persistence provides personalization without requiring accounts or a backend.

## Interaction model

- Search, multiple categories, rating, and sorting can be combined; filtering is applied to the complete matching dataset before pagination.
- Search, category, rating, and sort changes reset pagination to page one.
- Browser back and forward restore collection state from the URL.
- Name sorts ascending; rating and cook time sort descending.
- Saved records are stored locally and hydrated from the API when needed.

## Deployment

Netlify publishes the production build from `main`. The repository includes a single-page application fallback for direct route navigation and a service worker for installable offline use.

## What I would build next with more time

- Add optional user accounts so favorites, collections, shopping lists, profile details, and preferences synchronize across devices.
- Move personal data from browser storage to a small authenticated backend while keeping the current offline-first behavior.
- Add ingredient-based search, exclusions, and richer dietary controls for faster recipe discovery.
- Introduce weekly meal planning with drag-and-drop scheduling and automatic shopping-list generation.
- Expand component and end-to-end coverage around custom collections, offline recovery, and cooking mode.
- Add internationalization, right-to-left layout support, responsive image sources, and production performance telemetry.

## Tools and AI assistance

I used Visual Studio Code, Git, GitHub, Netlify, Playwright, Vitest, Oxlint, and browser development tools while building and testing the project.

I also used OpenAI Codex as an AI-assisted development tool. It supported code review, debugging, test generation, accessibility checks, responsive QA, documentation, and iterative design refinement. I reviewed the resulting changes, validated them through automated tests and production checks, and made the final implementation decisions.

AI assistance was used to accelerate the development workflow, not to replace verification or technical judgment.

## Data and attribution

Recipe content and photography are supplied by the [DummyJSON Recipes API](https://dummyjson.com/docs/recipes). Culina is a portfolio project and is not affiliated with DummyJSON.

## Author

Designed and engineered by [Michel Kachouh](https://github.com/MichelKachouh).
