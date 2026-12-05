# Glossary (frontend)

Backend words (JWT, middleware, hashing…) are in the backend repo's glossary: `../shopease-learning/docs/concepts/glossary.md`.

| Word                               | Meaning                                                                                                              |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **a11y**                           | "Accessibility" (a + 11 letters + y). Making the UI usable with a keyboard, screen reader, zoom…                     |
| **action** (Redux)                 | A plain object describing what happened: `{ type: 'auth/logout' }`                                                   |
| **ARIA**                           | HTML attributes (`aria-label`, `aria-invalid`, `role`) that describe UI to assistive technology                      |
| **async thunk**                    | A Redux action creator for async work; dispatches `pending`, `fulfilled`, `rejected` (`createAsyncThunk`)            |
| **Axios**                          | A library for sending HTTP requests                                                                                  |
| **badge**                          | The small count bubble on an icon (cart and wishlist counts in the Navbar)                                           |
| **blob** / object URL              | An in-memory file and a temporary `blob:` URL that points to it (CSV download)                                       |
| **bundle**                         | The few JS/CSS files Vite builds from all our source files                                                           |
| **chunk**                          | One of the JavaScript files Vite produces in `dist/assets/`                                                          |
| **code splitting**                 | Putting rarely used code (admin pages) in separate files loaded on demand (`lazy`)                                   |
| **component**                      | A function that returns JSX; the building block of a React UI                                                        |
| **controlled input**               | An input whose value lives in React state (`value` + `onChange`); RHF uses uncontrolled inputs + refs instead        |
| **`Controller`** (React Hook Form) | Connects a custom (non-`<input>`) component to a form field                                                          |
| **CORS**                           | Browser rule: JS may read another origin's response only if that server allows it                                    |
| **coverage**                       | Which lines of code ran during the tests (a floor for quality, not proof)                                            |
| **CSRF**                           | Another site makes the user's browser send a request that carries their cookies                                      |
| **custom hook**                    | A `use…` function that bundles hook logic for reuse (`useDebounce`)                                                  |
| **debounce**                       | Act only after a value stopped changing for a while (search box waits 400 ms)                                        |
| **design token**                   | A named design decision (a colour, a font) defined once (`--color-primary`)                                          |
| **dirty** (form)                   | A form whose values differ from its starting values (`formState.isDirty`)                                            |
| **dispatch**                       | Send an action to the Redux store                                                                                    |
| **dynamic import**                 | `import('…')` as a function returning a Promise; the split point for Vite                                            |
| **effect**                         | Code that runs after render to sync with the outside world (`useEffect`)                                             |
| **eligibility check**              | Asking the server whether the current user may do something, and showing UI accordingly (the server still re-checks) |
| **env variable**                   | A setting from `.env`; in Vite only `VITE_*` ones reach the browser (and they are public)                            |
| **fake timers**                    | A test clock moved by hand (`vi.useFakeTimers()`, `vi.advanceTimersByTime`)                                          |
| **Fast Refresh / HMR**             | In dev, saving a file updates the page without a full reload, keeping state                                          |
| **guard** (route)                  | A route element that lets a visitor in (`<Outlet/>`) or redirects (`<Navigate/>`)                                    |
| **hook**                           | A `use…` function that gives components React features (state, effects, store, router)                               |
| **Immer**                          | Library inside Redux Toolkit that turns "mutating" reducer code into new immutable objects                           |
| **interceptor**                    | A function Axios runs on every request or response (like middleware)                                                 |
| **jsdom**                          | A fake browser DOM running in Node.js, used by tests                                                                 |
| **JSX**                            | HTML-like syntax inside JavaScript: `<Button>Save</Button>`                                                          |
| **KPI**                            | Key performance indicator: one headline number (revenue, orders…)                                                    |
| **layout route**                   | A route without a path that wraps child pages (Navbar + `<Outlet/>` + Footer)                                        |
| **lazy initializer**               | A function given as initial state; called when a store/state is created (e.g. to read sessionStorage)                |
| **lazy loading**                   | Loading a component's code only when it is first needed                                                              |
| **localStorage**                   | Browser key-value storage that survives reloads; readable by any script on the page                                  |
| **MSW**                            | Mock Service Worker: intercepts HTTP requests in tests and answers with fake data                                    |
| **multipart/form-data**            | The request format for sending files (`FormData`)                                                                    |
| **open redirect**                  | A bug where a URL parameter can send users to any external site                                                      |
| **optimistic update**              | Change the screen before the server answers; roll back if it fails                                                   |
| **origin**                         | scheme + host + port, e.g. `http://localhost:5173`                                                                   |
| **pagination** / **meta**          | Showing a list in pages; the API sends `meta = { page, limit, total, pages }`                                        |
| **pessimistic update**             | Wait for the server's OK, then change the screen                                                                     |
| **polling**                        | Asking the server again at an interval until something changes                                                       |
| **preflight**                      | The `OPTIONS` request a browser sends before a "non-simple" cross-origin request                                     |
| **props**                          | The inputs a parent passes to a component                                                                            |
| **query string** / search params   | The `?key=value&…` part of a URL; `useSearchParams` reads and writes it                                              |
| **race condition** (fetching)      | An older response arriving after a newer one; solved with an `ignore` flag                                           |
| **radio group** (ARIA)             | A set of options where exactly one can be chosen; `role="radiogroup"` + `role="radio"` + `aria-checked`              |
| **reducer**                        | A pure function `(state, action) → newState`                                                                         |
| **re-render**                      | React calling a component again because its props/state/store data changed                                           |
| **resolver**                       | The adapter that lets React Hook Form validate with a Zod schema                                                     |
| **rollback**                       | Putting the remembered previous state back after a failed optimistic update                                          |
| **roving tabindex**                | Only one item of a widget has `tabIndex=0`, so the widget is one Tab stop; arrow keys move inside it                 |
| **schema** (Zod)                   | A description of valid data plus error messages                                                                      |
| **selector**                       | A function that reads one piece of the Redux state                                                                   |
| **sessionStorage**                 | Browser storage that lives as long as the tab (survives refresh, not a new tab)                                      |
| **skeleton screen**                | Grey placeholder shapes shown while content loads                                                                    |
| **slice**                          | One part of the Redux state with its reducers and actions (`authSlice`)                                              |
| **slug**                           | A readable, URL-safe name (`cotton-t-shirt`) used in `/product/:slug`                                                |
| **source of truth**                | The one place whose data wins; for the cart it is the server                                                         |
| **SPA**                            | Single Page Application: one HTML page, JS swaps the content                                                         |
| **stale response**                 | An answer that arrives after the page no longer wants it (ignored with an `ignore` flag in the effect)               |
| **state**                          | A component's (or the store's) memory that triggers re-renders when changed                                          |
| **state machine**                  | A fixed set of states and allowed transitions (order status)                                                         |
| **store**                          | The single Redux object holding global state                                                                         |
| **StrictMode**                     | Dev-only React mode that double-runs effects to reveal bugs                                                          |
| **Stripe Checkout**                | A payment page hosted by Stripe; we redirect to it and never touch card numbers                                      |
| **throttle**                       | Act at most once per time window (unlike debounce, it fires while changes continue)                                  |
| **thunk**                          | A function for async Redux work that can dispatch actions (`createAsyncThunk`)                                       |
| **toast**                          | A small pop-up message that disappears after a few seconds                                                           |
| **unwrap()**                       | Turns a thunk result into a normal promise: returns the payload or throws the error                                  |
| **URL as state**                   | Keeping shareable UI state (filters, page) in the URL instead of component state                                     |
| **Vite**                           | The build tool and dev server                                                                                        |
| **Vitest**                         | The test runner (Jest-compatible, built on Vite)                                                                     |
| **webhook**                        | A request a service (Stripe) sends to OUR server to report an event, signed so it can't be faked                     |
| **wizard**                         | A form split into steps (address → payment → review), one decision per step                                          |
| **XSS**                            | Cross-site scripting: an attacker's JavaScript runs on our page                                                      |
