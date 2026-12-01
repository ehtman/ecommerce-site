# ShopEase – Learning Build (Client)

The **React frontend** of ShopEase, a full online store (MERN: **M**ongoDB, **E**xpress, **R**eact, **N**ode.js), rebuilt **one module at a time** so you can learn how a real Single Page Application is put together.

The backend lives in its own learning repo: **`../shopease-learning`** (on this computer: `C:\Users\Zain Goraya\Downloads\shop\shopease-learning`). Read that repo first if you have not. This repo continues its roadmap at step **11**.

Every step is a git **branch**. Each branch holds everything from the step before, plus one new module. Each branch:

- installs, builds and passes all its tests on its own
- has beginner comments on almost every line of code (the _why_, not just the _what_)
- has a `README.md` in every `src/` folder, a module guide, a "how to think" mind map and concept docs
- has automated tests (Vitest + Testing Library + MSW) with a coverage gate

---

## Roadmap (stacked branches)

| #   | Branch               | Adds                                                                                                                                                                                  | Status  |
| --- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| 11  | `main`               | Foundation (Vite, Tailwind, Axios, Redux, Router, guards, layouts, common components) + auth pages (login, register, admin login, verify email, forgot/reset password, Google button) | ✅ done |
| 12  | `12-account`         | Account pages: profile editing, change password, saved addresses                                                                                                                      | ✅ done |
| 13  | `13-catalog`         | Categories, products, shop page with filters, product page                                                                                                                            | ✅ done |
| 14  | `14-cart-wishlist`   | Cart and wishlist pages, counts in the Navbar                                                                                                                                         | ✅ done |
| 15  | `15-checkout-orders` | Checkout (coupons, cash on delivery / Stripe card), orders pages                                                                                                                      | ✅ done |
| 16  | `16-reviews`         | Product reviews UI: list + pagination, average/count, eligibility-driven write form, edit/delete own review, keyboard-accessible star rating                                          | ✅ done |
| 17  | `17-admin`           | Admin panel: dashboard, products, categories, inventory, orders, customers, reviews, coupons, reports                                                                                 | ✅ done |

```mermaid
flowchart LR
  A[main<br/>11 foundation + auth] --> B[12 account] --> C[13 catalog] --> D[14 cart-wishlist]
  D --> E[15 checkout-orders] --> F[16 reviews] --> G[17 admin]
```

To see exactly what one step added: `git diff main..12-account`.

---

## Quick start

You need: **Node.js 20+** and a running ShopEase API.
Full step-by-step guide: [docs/guides/setup-local.md](docs/guides/setup-local.md).

```bash
# 1) Install
npm install

# 2) Create your .env (PowerShell: Copy-Item .env.example .env)
cp .env.example .env
#    Point VITE_API_URL at a running API:
#    - the full reference API "_refserver" (recommended while the backend repo is unfinished):
#        VITE_API_URL=http://localhost:5001/api
#    - or the learning backend (shopease-learning/server):
#        VITE_API_URL=http://localhost:5000/api

# 3) Start the dev server
npm run dev                 # → http://localhost:5173
```

Log in as the seeded admin at **http://localhost:5173/admin/login** (`admin@shopease.pk` / `Admin12345` on the reference API), or register a customer at `/register` and click the verification link in **Mailpit** (http://localhost:8025).

> **npm 11 note.** npm blocks package install scripts unless you approve them. This client
> needs none (Vite 8 ships prebuilt binaries). If you see an "install-scripts" warning, it is
> safe to ignore.

---

## npm scripts

| Command                 | What it does                                                      |
| ----------------------- | ----------------------------------------------------------------- |
| `npm run dev`           | Start the Vite dev server with hot reload → http://localhost:5173 |
| `npm run build`         | Build the production bundle into `dist/`                          |
| `npm run preview`       | Serve `dist/` locally like a real host → http://localhost:4173    |
| `npm test`              | Run all tests once (Vitest + Testing Library + MSW)               |
| `npm run test:watch`    | Re-run tests when files change                                    |
| `npm run test:coverage` | All tests + coverage report (fails under 85% lines)               |
| `npm run lint`          | Check code with ESLint (React hooks, Fast Refresh, accessibility) |
| `npm run lint:fix`      | Auto-fix what ESLint can                                          |
| `npm run format`        | Format all files with Prettier                                    |
| `npm run format:check`  | Check formatting without changing files (used by CI)              |

---

## Tech stack

| Concern                 | Library                                         | Concept doc                                                                                                                                                                                                                  |
| ----------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build tool + dev server | Vite 8                                          | [01 How a SPA works](docs/concepts/01-how-a-spa-works.md), [18 Code splitting](docs/concepts/18-code-splitting-lazy-loading.md)                                                                                              |
| UI                      | React 19                                        | [02 Components, props, state](docs/concepts/02-react-components-props-state.md), [03 Hooks](docs/concepts/03-hooks.md)                                                                                                       |
| Routing                 | React Router 7                                  | [04 Routing and guards](docs/concepts/04-routing-and-guards.md), [12 URL as state](docs/concepts/12-url-state-and-debouncing.md)                                                                                             |
| Global state            | Redux Toolkit + React Redux                     | [05 Redux Toolkit](docs/concepts/05-redux-toolkit-state.md), [14 Async thunks](docs/concepts/14-async-thunks-server-truth.md)                                                                                                |
| HTTP                    | Axios                                           | [06 Talking to the API](docs/concepts/06-talking-to-the-api-axios.md), [13 Data fetching and UI states](docs/concepts/13-data-fetching-and-ui-states.md)                                                                     |
| Forms + validation      | React Hook Form + Zod                           | [07 Forms and validation](docs/concepts/07-forms-and-validation-rhf-zod.md), [11 Form state](docs/concepts/11-form-state-and-update-strategies.md), [15 Wizard state](docs/concepts/15-multi-step-forms-and-wizard-state.md) |
| Styling                 | Tailwind CSS v4, lucide-react icons             | [08 Styling with Tailwind](docs/concepts/08-styling-tailwind.md)                                                                                                                                                             |
| Notifications           | react-hot-toast                                 |                                                                                                                                                                                                                              |
| Google sign-in          | @react-oauth/google                             |                                                                                                                                                                                                                              |
| Charts (admin)          | recharts                                        | [19 Data tables, admin UX and charts](docs/concepts/19-data-tables-admin-ux-charts.md)                                                                                                                                       |
| Tests                   | Vitest, Testing Library, user-event, jsdom, MSW | [09 Frontend testing](docs/concepts/09-frontend-testing.md)                                                                                                                                                                  |
| Security                |                                                 | [10 Frontend security](docs/concepts/10-frontend-security.md), [16 Payments from the frontend](docs/concepts/16-payments-from-the-frontend.md)                                                                               |

---

## Docs map

**Start here:** [docs/00-start-here.md](docs/00-start-here.md)

**Concepts** (frontend engineering basics, in simple words)

1. [How a Single Page Application works](docs/concepts/01-how-a-spa-works.md)
2. [React: components, props and state](docs/concepts/02-react-components-props-state.md)
3. [Hooks](docs/concepts/03-hooks.md)
4. [Routing and route guards](docs/concepts/04-routing-and-guards.md)
5. [Global state with Redux Toolkit](docs/concepts/05-redux-toolkit-state.md)
6. [Talking to the API with Axios](docs/concepts/06-talking-to-the-api-axios.md)
7. [Forms and validation (React Hook Form + Zod)](docs/concepts/07-forms-and-validation-rhf-zod.md)
8. [Styling with Tailwind CSS](docs/concepts/08-styling-tailwind.md)
9. [Frontend testing](docs/concepts/09-frontend-testing.md)
10. [Frontend security](docs/concepts/10-frontend-security.md)
11. [Form state and update strategies](docs/concepts/11-form-state-and-update-strategies.md)
12. [The URL as state, and debouncing](docs/concepts/12-url-state-and-debouncing.md)
13. [Data fetching, loading/error/empty states and pagination UX](docs/concepts/13-data-fetching-and-ui-states.md)
14. [Async thunks and the server as the source of truth](docs/concepts/14-async-thunks-server-truth.md)
15. [Multi-step forms and wizard state](docs/concepts/15-multi-step-forms-and-wizard-state.md)
16. [Payments from the frontend (redirects, and never trusting the client)](docs/concepts/16-payments-from-the-frontend.md)
17. [Accessible custom inputs and UI driven by server eligibility](docs/concepts/17-accessible-inputs-and-server-eligibility.md)
18. [Code splitting and lazy loading](docs/concepts/18-code-splitting-lazy-loading.md)
19. [Data tables, admin UX and charts](docs/concepts/19-data-tables-admin-ux-charts.md)

- [Glossary](docs/concepts/glossary.md)

**Mind maps** (how to think while building)

- [How to think about any frontend module](docs/mind-maps/00-how-to-think-frontend.md)
- [11 – Foundation + auth](docs/mind-maps/11-foundation-auth.md)
- [12 – Account](docs/mind-maps/12-account.md)
- [13 – Catalog](docs/mind-maps/13-catalog.md)
- [14 – Cart + wishlist](docs/mind-maps/14-cart-wishlist.md)
- [15 – Checkout + orders](docs/mind-maps/15-checkout-orders.md)
- [16 – Reviews](docs/mind-maps/16-reviews.md)
- [17 – Admin panel](docs/mind-maps/17-admin.md)

**Modules**

- [11 – Foundation + auth](docs/modules/11-foundation-auth.md)
- [12 – Account](docs/modules/12-account.md)
- [13 – Catalog](docs/modules/13-catalog.md)
- [14 – Cart + wishlist](docs/modules/14-cart-wishlist.md)
- [15 – Checkout + orders](docs/modules/15-checkout-orders.md)
- [16 – Reviews](docs/modules/16-reviews.md)
- [17 – Admin panel](docs/modules/17-admin.md)

**Guides**

- [Local setup (Windows first)](docs/guides/setup-local.md)
- [The branch recipe for UI branches](docs/guides/branch-recipe-frontend.md)
- [Git workflow](docs/guides/git-workflow.md)

**Code folders**: every folder in `src/` has its own `README.md`. Start with [src/README.md](src/README.md). Tests: [tests/README.md](tests/README.md).

**History**: [CHANGELOG.md](CHANGELOG.md)
