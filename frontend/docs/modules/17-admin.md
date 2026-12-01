# Module 17 – Admin panel

The last client branch builds the **back office**: a dashboard with charts, and screens to manage products (with image upload), categories, stock, orders, customers, reviews, coupons and sales reports. Every page is **lazy-loaded** behind `AdminRoute`.

New concepts: [18 – Code splitting and lazy loading](../concepts/18-code-splitting-lazy-loading.md) · [19 – Data tables, admin UX and charts](../concepts/19-data-tables-admin-ux-charts.md).

## What you can do after this branch

- See revenue, orders, customers, products and low stock at a glance, with a revenue line chart and an orders-by-status donut (7 days / 30 days / 12 months)
- Search, filter and page through products; add or edit a product with images (drag & drop, upload progress) and specifications; delete (or deactivate) it
- Manage the two-level category tree
- Adjust stock with a reason and read the stock history
- Work through orders by status and move an order to its **next valid** status (tracking number when shipping, a reason when cancelling)
- Look up customers, see their orders, deactivate or re-activate their account
- Hide, show or delete reviews
- Create, edit and delete coupons (percentage with a cap, or a fixed amount)
- Run a sales report by day/week/month and export it as CSV

## Pages

| Page            | File                                 | What it shows                                                                        |
| --------------- | ------------------------------------ | ------------------------------------------------------------------------------------ |
| Dashboard       | `pages/admin/DashboardPage.jsx`      | Greeting, 5 KPI cards, revenue line chart, status donut, recent orders, top products |
| Products        | `pages/admin/ProductsPage.jsx`       | Searchable/filterable table, pagination, edit link, delete with confirm              |
| Product form    | `pages/admin/ProductFormPage.jsx`    | Create/edit: info, pricing, inventory, ImageUploader, specifications, switches       |
| Categories      | `pages/admin/CategoriesPage.jsx`     | Tree table, add/edit in a Modal, delete with confirm                                 |
| Inventory       | `pages/admin/InventoryPage.jsx`      | Stock lowest first with coloured badges, adjust dialog + history                     |
| Orders          | `pages/admin/OrdersPage.jsx`         | Status tabs, search, payment status, date range, pagination                          |
| Order detail    | `pages/admin/OrderDetailPage.jsx`    | Items, totals, timeline, customer, address, payment, status update form              |
| Customers       | `pages/admin/CustomersPage.jsx`      | Search, active/deactivated filter, orders count, money spent                         |
| Customer detail | `pages/admin/CustomerDetailPage.jsx` | Details, badges, orders, activate/deactivate with confirm                            |
| Reviews         | `pages/admin/ReviewsPage.jsx`        | Rating/visibility filters, hide/show, delete with confirm                            |
| Coupons         | `pages/admin/CouponsPage.jsx`        | Table with computed state, add/edit Modal, delete with confirm                       |
| Reports         | `pages/admin/ReportsPage.jsx`        | Date range + grouping, totals, bar chart, 3 tables, CSV export                       |

The branch 11 placeholder `AdminDashboardPage.jsx` is gone; `DashboardPage.jsx` (reference name) replaces it.

## Routes

All behind `AdminRoute` (guests → `/admin/login`, customers → `/`) inside `AdminLayout`, all lazy.

| URL                        | Page               |
| -------------------------- | ------------------ |
| `/admin`                   | DashboardPage      |
| `/admin/products`          | ProductsPage       |
| `/admin/products/new`      | ProductFormPage    |
| `/admin/products/:id/edit` | ProductFormPage    |
| `/admin/categories`        | CategoriesPage     |
| `/admin/inventory`         | InventoryPage      |
| `/admin/orders`            | OrdersPage         |
| `/admin/orders/:id`        | OrderDetailPage    |
| `/admin/customers`         | CustomersPage      |
| `/admin/customers/:id`     | CustomerDetailPage |
| `/admin/reviews`           | ReviewsPage        |
| `/admin/coupons`           | CouponsPage        |
| `/admin/reports`           | ReportsPage        |
| `/admin/*` (unknown)       | NotFoundPage       |

```mermaid
flowchart TD
  AR[AdminRoute] --> AL["AdminLayout<br/>sidebar LINKS + Suspense"]
  AL --> D["/admin (Dashboard)"]
  AL --> P["products · products/new · products/:id/edit"]
  AL --> C["categories"] & I["inventory"]
  AL --> O["orders · orders/:id"]
  AL --> U["customers · customers/:id"]
  AL --> RV["reviews"] & CP["coupons"] & RP["reports"]
```

## State

No new Redux slice. Admin data is used by **one page at a time**, so it lives in page state, loaded with `hooks/useRequest.js`:

```js
const request = useCallback(() => adminApi.products(params), [/* the filters */]);
const { data, meta, loading, error, reload } = useRequest(request);
// data: the rows (or object) · meta: { page, pages, total } · reload(): load again after a change
```

| Page state                           | Example                                                                                  |
| ------------------------------------ | ---------------------------------------------------------------------------------------- |
| filters (one object or a few values) | `{ search, category, status, page }`                                                     |
| dialog state                         | `editing` (null / `{}` new / a record), `deleting`                                       |
| busy flags                           | `busy` while a confirm dialog's action runs                                              |
| form state                           | React Hook Form + Zod (`categorySchema`, `productSchema`, `couponSchema`, `stockSchema`) |

## API (`api/adminApi.js`)

| Function                                             | Endpoint                                                                 |
| ---------------------------------------------------- | ------------------------------------------------------------------------ |
| `stats(range)`                                       | GET `/admin/dashboard/stats?range=7d\|30d\|12m`                          |
| `salesReport({ from, to, groupBy })`                 | GET `/admin/reports/sales`                                               |
| `uploadImage(file, folder, onProgress)`              | POST `/uploads/image?folder=` (multipart, field `image`)                 |
| `deleteUpload(publicId)`                             | DELETE `/uploads/image` `{ publicId }`                                   |
| `categories()` / `create/update/deleteCategory`      | GET `/admin/categories` · POST/PUT/DELETE `/categories`                  |
| `products(params)` / `product(id)` / `lowStock()`    | GET `/admin/products`, `/admin/products/:id`, `/low-stock`               |
| `create/update/deleteProduct`, `updateStock`         | POST/PUT/DELETE `/products`, PATCH `/products/:id/stock`                 |
| `orders(params)` / `order(id)` / `updateOrderStatus` | GET `/admin/orders`, GET `/orders/:id`, PATCH `/admin/orders/:id/status` |
| `customers` / `customer` / `setCustomerStatus`       | GET `/admin/users`, `/admin/users/:id`, PATCH `…/status`                 |
| `reviews` / `setReviewVisibility` / `deleteReview`   | GET `/admin/reviews`, PATCH `…/visibility`, DELETE `/reviews/:id`        |
| `coupons` / `create/update/deleteCoupon`             | `/admin/coupons(/:id)`                                                   |

## Data flows

### Product with images

```mermaid
sequenceDiagram
  participant A as Admin
  participant F as ProductFormPage
  participant U as ImageUploader
  participant S as Server
  A->>U: choose / drop mug.png
  U->>U: check type (JPG/PNG/WEBP) and size (≤ 2 MB)
  U->>S: POST /uploads/image (multipart/form-data, field "image")
  S-->>U: 201 { url, publicId }
  U->>F: onChange([...images, { url, publicId }])
  A->>F: Save product
  F->>F: Zod validates (SKU, prices, specs…) + "at least one image"
  F->>S: POST /products { ...values, images }
  S-->>F: 201 "Product created"
  F-->>A: toast + navigate to /admin/products
```

Removing a **new** upload before saving calls `DELETE /uploads/image` (no orphan files). Removing an image that is already **saved** on the product does not: the server deletes it when the product is saved.

### Order status

```mermaid
sequenceDiagram
  participant A as Admin
  participant P as OrderDetailPage
  participant S as Server
  P->>S: GET /orders/:id
  S-->>P: order (status: processing)
  P-->>A: dropdown = ORDER_TRANSITIONS.processing = [shipped, cancelled]
  A->>P: shipped + tracking "TCS123"
  P->>S: PATCH /admin/orders/:id/status { status, trackingNumber }
  S-->>P: 200 "Order marked as shipped"
  P->>S: GET /orders/:id (reload)
  P-->>A: new status, timeline entry, next option: delivered
```

### Sales report export

`GET /admin/reports/sales` → table on screen → **Export CSV** builds the file in the browser (`downloadCsv`) and downloads `shopease-sales-<from>-to-<to>.csv`.

## Files map (build order)

| Layer      | Files                                                                                                                                                                                                             |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dependency | `recharts` (^3.10.1, same as the reference)                                                                                                                                                                       |
| Utils      | `constants.js` (`PAYMENT_STATUSES`, `DASHBOARD_RANGES`, `STOCK_LEVELS`, `IMAGE_UPLOAD`), `validators.js` (category/product/coupon/stock schemas), `format.js` (`downloadCsv`, `categoryOptionLabel`)              |
| API        | `api/adminApi.js`                                                                                                                                                                                                 |
| Hooks      | `hooks/useRequest.js`                                                                                                                                                                                             |
| Components | `components/admin/AdminParts.jsx` (`DataTable`, `StatCard`, `PageHeader`, `LoadError`), `components/common/ImageUploader.jsx`                                                                                     |
| Pages      | `pages/admin/*` (12 pages)                                                                                                                                                                                        |
| Routes     | `routes/AppRoutes.jsx` (13 lazy routes), `layouts/AdminLayout.jsx` (9 sidebar links)                                                                                                                              |
| Tests      | `tests/msw/handlers/admin.js`, `tests/msw/fixtures/admin.js`, `tests/helpers/admin.js`, `tests/pages/admin/*`, `tests/routes/adminRoutes.test.jsx`, `tests/components/admin.test.jsx`, `tests/unit/admin.test.js` |

## Tests

| File                                         | Covers                                                                                                                                                     |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/pages/admin/DashboardPage.test.jsx`   | KPIs, recharts SVG output (line + legend), tables, range reload, empty charts, error + retry                                                               |
| `tests/pages/admin/ProductsPage.test.jsx`    | rows, skeletons, pagination, debounced search, category/status filters, delete confirm/back/error                                                          |
| `tests/pages/admin/ProductFormPage.test.jsx` | validation (no request), compare-at rule, spec rows, "needs an image", **multipart upload**, create body, 409 under SKU, edit prefill, PUT without stock   |
| `tests/pages/admin/CategoriesPage.test.jsx`  | tree order, parent options, validation, create/edit bodies, server field error, delete refused/OK                                                          |
| `tests/pages/admin/InventoryPage.test.jsx`   | sort/status params, badge colours, history, validation, adjust success, server message, search                                                             |
| `tests/pages/admin/OrdersPage.test.jsx`      | tabs, filter params, empty/error; detail: **only valid next statuses** for every status, end states, confirm/cancel/ship (tracking required), payment info |
| `tests/pages/admin/CustomersPage.test.jsx`   | list badges, filters; detail, deactivate/activate with confirm, errors                                                                                     |
| `tests/pages/admin/ReviewsPage.test.jsx`     | rows, hide/show, delete with confirm, filters, errors                                                                                                      |
| `tests/pages/admin/CouponsPage.test.jsx`     | table text, validation, expiry ≥ start, fixed-coupon body, edit prefill, 409 under code, delete                                                            |
| `tests/pages/admin/ReportsPage.test.jsx`     | default range, chart, tables, filter reload, **CSV download** (mocked `URL.createObjectURL`), empty, error                                                 |
| `tests/routes/adminRoutes.test.jsx`          | every admin URL × admin (heading) and × customer (redirected to `/`), guest → login, sidebar links/active state                                            |
| `tests/components/admin.test.jsx`            | DataTable states, StatCard, PageHeader, LoadError, ImageUploader (type/size/max, errors, remove → delete only new, drag & drop)                            |
| `tests/unit/admin.test.js`                   | all four schemas, `categoryOptionLabel`, `downloadCsv`, `useRequest` (reload, errors, race condition)                                                      |

Testing tricks used here: `spyRequests()` records a request and lets it **fall through** to the default MSW handler; multipart bodies are read as text (`readMultipart`) because jsdom's `File` is not Node's; recharts is pre-bundled for Vitest (`test.deps.optimizer`).

## Try it (manual)

1. Start `_refserver` and `npm run dev`; log in at `/admin/login` with the seeded admin.
2. DevTools → Network → JS: each sidebar section downloads its own `…Page-[hash].js` the first time.
3. Products → Add product: drop two images, watch the % on the tile, add a specification, save.
4. Inventory → Adjust a product with `-3` and a reason; reopen it to see the history.
5. Orders → open a pending order → the dropdown only offers _confirmed_ and _cancelled_. Move it all the way to _delivered_.
6. Reports → change "Group by" to Month → Export CSV and open the file in a spreadsheet.

## Exercises

1. Add a "Low stock only" checkbox on the Inventory page using `adminApi.lowStock()`.
2. Let the admin reorder product images by drag & drop (the first one is the main image).
3. Put the Orders filters in the URL (`useSearchParams`) so a filtered list can be bookmarked and Back works.
4. Add an "Export CSV" button to the Orders page. Which helper can you reuse?
5. Lazy-load **only the charts** of the dashboard (a `DashboardCharts` component with its own `lazy()`), so the KPI cards appear before recharts is downloaded. Measure the chunk sizes before and after.
