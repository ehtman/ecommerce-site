# 18 – Code splitting and lazy loading

## The problem: one huge JavaScript file

`npm run build` bundles our code and every library we import into JavaScript files in `dist/assets/`. Without help, that is **one** file. Every visitor downloads all of it before the first page appears, including code for screens they will never open.

The admin panel is the clearest example. It needs a chart library (recharts, about 330 kB before gzip) and twelve pages that only a handful of people ever see. Customers should not pay for that.

## The fix: split the bundle and load parts on demand

**Code splitting** cuts the bundle into several files ("chunks"). **Lazy loading** downloads a chunk only when it is needed.

In React, the two tools are `lazy()` and `<Suspense>`:

```jsx
import { lazy, Suspense } from 'react';

// 1) lazy(): "this component lives in another file; fetch it the first time it renders"
const CouponsPage = lazy(() => import('../pages/admin/CouponsPage'));

// 2) <Suspense>: what to show WHILE that file is downloading
<Suspense fallback={<FullPageSpinner />}>
  <Outlet />
</Suspense>;
```

`import('…')` with brackets is a **dynamic import**: a function call that returns a Promise of the module. Vite sees it at build time and puts that module (and everything only it uses) into its own chunk.

```mermaid
sequenceDiagram
  participant B as Browser
  participant R as React
  participant S as Server (static files)
  B->>S: GET index.html + index-[hash].js (store + router + auth)
  Note over B: customer shops: no admin code downloaded
  B->>R: admin opens /admin/coupons
  R->>R: CouponsPage is lazy → "suspend"
  R-->>B: show <Suspense> fallback (spinner)
  R->>S: GET CouponsPage-[hash].js
  S-->>R: the chunk
  R-->>B: render CouponsPage
```

## How ShopEase uses it

| Where                               | What is lazy                                | Effect                                                         |
| ----------------------------------- | ------------------------------------------- | -------------------------------------------------------------- |
| `routes/AppRoutes.jsx`              | `AdminLoginPage` and all 12 admin pages     | Customers never download admin code                            |
| `routes/AppRoutes.jsx`              | One `lazy()` **per page**                   | Opening Coupons does not download the Reports page             |
| Dashboard + Reports pages           | Only they import `recharts`                 | The chart library lands in a shared admin-only chunk           |
| `App.jsx` and `layouts/AdminLayout` | `<Suspense fallback={<FullPageSpinner />}>` | A spinner while a chunk downloads; the sidebar stays on screen |

After `npm run build` you can see the result:

```text
dist/assets/index-….js              ~465 kB   store, router, auth (everyone)
dist/assets/CouponsPage-….js          ~5 kB   only when /admin/coupons opens
dist/assets/DashboardPage-….js       ~51 kB   only for /admin
dist/assets/CartesianChart-….js     ~330 kB   recharts, shared by Dashboard + Reports
```

Vite also creates small **shared chunks** (e.g. `AdminParts-….js`, `Pagination-….js`) for code used by several lazy pages, so it is downloaded once.

## Where to put `<Suspense>`

`<Suspense>` catches the "I'm still loading" signal of **any lazy component below it**. The closer it is to the lazy component, the less of the screen is replaced by the fallback.

- `App.jsx` wraps **all** routes: a fallback for the very first lazy page (e.g. the admin login).
- `AdminLayout.jsx` wraps only `<Outlet/>`: when you move from Orders to Coupons, the **sidebar and top bar stay**, and only the content area shows a spinner.

## What to split (rules of thumb)

| Split                                                         | Don't split                                                  |
| ------------------------------------------------------------- | ------------------------------------------------------------ |
| Whole **routes** that many users never open (admin, settings) | Tiny components (the extra request costs more than it saves) |
| Heavy libraries used on one screen (charts, editors, maps)    | Things on the first screen everyone sees (Navbar, Home)      |
| Rare dialogs with big dependencies                            | Code that is needed immediately after (it would "waterfall") |

## Things to know

- **Default exports**: `lazy()` expects the module's `default` export. All our pages use `export default`.
- **Errors**: if a chunk fails to download (offline, a new deploy removed the old file), the lazy component throws. Big apps add an _error boundary_ that offers "Reload".
- **Tests**: a lazy page appears a moment later, so tests use `await screen.findBy…` (it waits) instead of `getBy…`. Vitest also pre-bundles recharts (`test.deps.optimizer` in `vite.config.js`) so the admin chunks load quickly under test.
- **Security**: splitting is about **speed**, not secrecy. Anyone can download `CouponsPage-….js`. The server's `protect` + `authorize('admin')` is what protects admin data.

## Try it

1. `npm run build` and look at the list of files and sizes.
2. `npm run preview`, open DevTools → Network → JS, log in as admin and click through the sidebar: a new file appears the first time each page opens.
3. Change `const CouponsPage = lazy(() => import(...))` into a normal `import CouponsPage from …`, build again, and compare the size of `index-….js`.
