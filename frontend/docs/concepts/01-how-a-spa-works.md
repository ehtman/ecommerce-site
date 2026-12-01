# 01 – How a Single Page Application (SPA) works

## The old way vs the SPA way

|                     | Classic multi-page site                               | **Single Page Application (our choice)**     |
| ------------------- | ----------------------------------------------------- | -------------------------------------------- |
| Clicking a link     | The browser asks the server for a whole new HTML page | JavaScript swaps the content; no full reload |
| Who builds the HTML | The server                                            | The browser (React), from JSON data          |
| Server's job        | Render pages                                          | Answer API requests with JSON                |
| Feels like          | A website                                             | An app                                       |

## What happens when you open http://localhost:5173/login

```mermaid
sequenceDiagram
  participant B as Browser
  participant H as Host (Vite / Vercel)
  participant A as API (Express)
  B->>H: GET /login
  H-->>B: index.html (always the same file!)
  B->>H: GET /assets/index-abc123.js + .css
  H-->>B: the bundled app
  Note over B: main.jsx runs → React draws <App/> into <div id="root">
  Note over B: React Router reads the URL "/login" → shows LoginPage
  B->>A: POST /api/auth/login (JSON) when the form is sent
  A-->>B: { success, message, data: { token, user } }
  Note over B: Redux saves the user → the Navbar re-renders
```

Key points:

1. There is **one** real HTML file: `index.html`. That is why it is called a _single page_ app.
2. For **every** URL the host must send that same `index.html`. On Vercel, `vercel.json` says so with a "rewrite". Without it, refreshing `/login` would give a 404 from the host.
3. **React Router** decides which page to show, by reading the URL in the browser.
4. Data comes from the **API** as JSON, not as HTML.

## The build step (Vite)

Browsers don't understand JSX (`<LoginPage />`) or imports from `node_modules`. **Vite** fixes that:

- `npm run dev`: serves your files on the fly, with **Hot Module Replacement** (save a file → the page updates without losing state).
- `npm run build`: bundles everything into a few small files in `dist/` (minified, with hashed names like `index-abc123.js` so browsers can cache them forever).
- `npm run preview`: serves `dist/` the way a real host would, to check the build.

```mermaid
flowchart LR
  S[src/*.jsx, *.js, *.css] --> V[Vite + plugins<br/>React, Tailwind] --> D[dist/index.html<br/>dist/assets/*.js, *.css]
  D --> Host[Vercel / any static host]
```

### Code splitting

`lazy(() => import('../pages/admin/AdminLoginPage'))` tells Vite to put the admin pages in a **separate file**. Customers never download admin code. You can see the extra files in the build output: `AdminLoginPage-xxxx.js`.

## Environment variables in the browser

`import.meta.env.VITE_API_URL` is replaced **at build time** with the value from `.env`. Only names starting with `VITE_` are exposed, and they end up **inside the public JavaScript**. Anyone can read them in DevTools.

> Rule: a `VITE_` variable is **configuration**, never a **secret**. Secrets (JWT secret, Stripe secret key, database password) live only on the server.

## Check yourself

1. Why does the host need a rewrite rule for a SPA?
2. Where does the HTML of the login page come from: the server or the browser?
3. Why must `VITE_GOOGLE_CLIENT_ID` never be a secret?
4. What does code splitting save, and for whom?

## In this repo

- `index.html`, `src/main.jsx`, `vercel.json`, `vite.config.js`
- `src/routes/AppRoutes.jsx` (lazy admin pages)
