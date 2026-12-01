# src/pages/admin/

Admin pages are **lazy-loaded** (`lazy(() => import(...))` in `AppRoutes.jsx`), so customers never download them.

| File                     | Route                       | Notes                                                       |
| ------------------------ | --------------------------- | ----------------------------------------------------------- |
| `AdminLoginPage.jsx`     | `/admin/login` (GuestRoute) | `POST /auth/admin/login` (admins only, stricter rate limit) |
| `AdminDashboardPage.jsx` | `/admin` (AdminRoute)       | **Placeholder**; the real dashboard arrives in branch 17    |

Later (17): Products, ProductForm, Categories, Inventory, Orders, OrderDetail, Customers, CustomerDetail, Reviews, Coupons, Reports.
