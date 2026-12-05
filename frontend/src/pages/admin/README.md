# src/pages/admin/

Admin pages are **lazy-loaded** (`lazy(() => import(...))` in `AppRoutes.jsx`, one chunk per page), so customers never download them.
Each page loads its data with `hooks/useRequest.js` and shows it with `components/admin/AdminParts.jsx`.
Concepts: [18 – Code splitting](../../../docs/concepts/18-code-splitting-lazy-loading.md) · [19 – Data tables, admin UX and charts](../../../docs/concepts/19-data-tables-admin-ux-charts.md).

| File                     | Route                                             | Notes                                                                  |
| ------------------------ | ------------------------------------------------- | ---------------------------------------------------------------------- |
| `AdminLoginPage.jsx`     | `/admin/login` (GuestRoute)                       | `POST /auth/admin/login` (admins only, stricter rate limit)            |
| `DashboardPage.jsx`      | `/admin`                                          | KPIs, recharts line + donut, recent orders, top products, range picker |
| `ProductsPage.jsx`       | `/admin/products`                                 | Search (debounced), category/status filters, pagination, delete        |
| `ProductFormPage.jsx`    | `/admin/products/new`, `/admin/products/:id/edit` | RHF + `productSchema`, `useFieldArray` specs, ImageUploader            |
| `CategoriesPage.jsx`     | `/admin/categories`                               | Tree table, Modal form (`categorySchema`), delete                      |
| `InventoryPage.jsx`      | `/admin/inventory`                                | Lowest stock first, adjust dialog (`stockSchema`) + history            |
| `OrdersPage.jsx`         | `/admin/orders`                                   | Status tabs, search, payment + date filters                            |
| `OrderDetailPage.jsx`    | `/admin/orders/:id`                               | Status form offers only `ORDER_TRANSITIONS[status]`                    |
| `CustomersPage.jsx`      | `/admin/customers`                                | Search, active/deactivated filter                                      |
| `CustomerDetailPage.jsx` | `/admin/customers/:id`                            | Orders, activate/deactivate with confirm                               |
| `ReviewsPage.jsx`        | `/admin/reviews`                                  | Hide/show, delete with confirm, filters                                |
| `CouponsPage.jsx`        | `/admin/coupons`                                  | Modal form (`couponSchema`), delete                                    |
| `ReportsPage.jsx`        | `/admin/reports`                                  | Range + grouping, bar chart, tables, CSV export                        |

All admin routes are behind `AdminRoute` (guests → `/admin/login`, customers → `/`). The server checks the admin role again on every request.
