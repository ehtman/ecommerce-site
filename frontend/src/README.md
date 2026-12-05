# src/

All application code. `index.html` loads `main.jsx`, which starts everything.

```mermaid
flowchart LR
  main[main.jsx] --> App[App.jsx] --> routes[routes/] --> layouts[layouts/] --> pages[pages/]
  pages --> components[components/]
  pages --> store[store/] --> api[api/]
  pages --> api
  api & store & pages --> utils[utils/]
```

| File / folder                         | What it is                                                                                                                 |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `main.jsx`                            | Entry point: interceptors, providers (Google, Redux, Router), renders `<App/>`                                             |
| `App.jsx`                             | Root component: checks a saved token on start, loads cart + wishlist for customers (14), renders routes and the toast area |
| [`api/`](api/README.md)               | Axios instance + one function per backend endpoint                                                                         |
| [`store/`](store/README.md)           | Redux store and slices (global state)                                                                                      |
| [`routes/`](routes/README.md)         | URL → page map and route guards                                                                                            |
| [`layouts/`](layouts/README.md)       | Frames around pages (store, account, admin)                                                                                |
| [`components/`](components/README.md) | Reusable UI building blocks                                                                                                |
| [`hooks/`](hooks/README.md)           | Custom hooks: `useDebounce`, `useDebouncedParam` (branch 13), `useCustomerAction` (branch 14), `useRequest` (branch 17)    |
| [`pages/`](pages/README.md)           | One component per screen                                                                                                   |
| [`utils/`](utils/README.md)           | Plain JavaScript helpers: constants, validation, formatting, storage                                                       |
| [`styles/`](styles/README.md)         | Tailwind CSS entry and design tokens                                                                                       |

Build order (how a developer writes it): utils → api → store → routes → components/layouts → pages.
