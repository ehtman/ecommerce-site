# src/routes/

Which URL shows which page, and who may open it. Concept: [04 – Routing and guards](../../docs/concepts/04-routing-and-guards.md).

| File            | What it does                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `AppRoutes.jsx` | All `<Route>`s: store pages inside `MainLayout`, account pages inside `AccountLayout`, admin pages (lazy-loaded) inside `AdminLayout` |
| `guards.jsx`    | `ProtectedRoute` (customers), `AdminRoute` (admins), `GuestRoute` (logged-out visitors). They wait while `auth.status === 'checking'` |

The full routes table is in [docs/modules/11-foundation-auth.md](../../docs/modules/11-foundation-auth.md#routes); branch 12 adds `/account/addresses` ([docs/modules/12-account.md](../../docs/modules/12-account.md#routes)) and branch 13 adds the public `/shop` and `/product/:slug` ([module 13](../../docs/modules/13-catalog.md#routes)). Guards are UX only; the API enforces access.

Branch 14 adds `/cart` and `/account/wishlist` (ProtectedRoute); see [docs/modules/14-cart-wishlist.md](../../docs/modules/14-cart-wishlist.md#routes).

Branch 15 adds `/checkout`, `/order-success/:id`, `/account/orders` and `/account/orders/:id` (see [15-checkout-orders](../../docs/modules/15-checkout-orders.md#routes)).

Branch 17 adds the admin routes (one lazy chunk per page): see [docs/modules/17-admin.md](../../docs/modules/17-admin.md#routes).
