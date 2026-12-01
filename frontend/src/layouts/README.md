# src/layouts/

Layout routes: they render the shared frame and the current page through `<Outlet/>`.

| File                | Frame                                                                    | Used for                                                                                 |
| ------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `MainLayout.jsx`    | Navbar + UnverifiedBanner + page + Footer                                | every store page (public and customer)                                                   |
| `AccountLayout.jsx` | "My account" title, tab menu (`TABS`), page                              | `/account/*` (Profile and Addresses since branch 12, Wishlist since 14, Orders since 15) |
| `AdminLayout.jsx`   | dark sidebar (`LINKS`), top bar with name + logout, page in `<Suspense>` | `/admin/*` (only Dashboard in branch 11)                                                 |

Adding a tab/link later = one line in `TABS` / `LINKS`.
