# Mind map – 17 Admin panel

Following [00 – How to think (frontend)](00-how-to-think-frontend.md).

```mermaid
mindmap
  root((17 Admin panel))
    Journeys
      How is the shop doing? → dashboard
      New product with photos
      Restock with a reason
      Work the pending-orders queue
      Help a customer / block an abuser
      Moderate reviews
      Run a promotion → coupon
      Monthly report → CSV
    API
      /admin/dashboard/stats /admin/reports/sales
      /uploads/image multipart
      /admin/products /products /stock
      /admin/categories /categories
      /admin/orders /orders/:id status
      /admin/users status
      /admin/reviews visibility
      /admin/coupons
    Routes
      AdminRoute + AdminLayout
      13 lazy routes
      sidebar LINKS
    State
      page state + useRequest
      filters → page 1
      dialogs: editing / deleting
      no new slice
    Components
      DataTable StatCard PageHeader LoadError
      ImageUploader
      recharts Line Pie Bar
    UX
      confirm destructive actions
      only valid next status
      skeletons, empty text, retry
      aria-labels on icon buttons
    Tests
      MSW admin handlers + fixtures
      request spies that fall through
      FormData upload, CSV, charts
      customer → redirected
```

## 1. Users and journeys

| Actor            | Can                       | Must never                                                        |
| ---------------- | ------------------------- | ----------------------------------------------------------------- |
| Admin            | everything in this branch | skip a confirmation on delete/deactivate/cancel                   |
| Customer / guest | –                         | open any `/admin/*` page (guard) or call the API (server 403/401) |

Key journeys:

- _Pending order → confirmed → processing → shipped (tracking) → delivered_, one step at a time.
- _New product → upload images first → save JSON with image URLs → back to the list._
- _Report → change range → export the same rows as CSV._

## 2. API contract (from the reference server)

| Method + path                         | Body / query                           | `data` on success                                                      | Typical errors                   |
| ------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------- | -------------------------------- |
| GET `/admin/dashboard/stats`          | `range=7d\|30d\|12m`                   | KPIs, `revenueSeries`, `ordersByStatus`, `recentOrders`, `topProducts` | 401, 403                         |
| GET `/admin/reports/sales`            | `from`, `to`, `groupBy`                | `{ totals, rows, byCategory, topProducts }`                            | 400                              |
| POST `/uploads/image?folder=`         | multipart, field `image`               | `{ url, publicId }` (201)                                              | 400 no/invalid file, 413 too big |
| GET `/admin/products`                 | `search, category, status, sort, page` | rows + `meta`                                                          | –                                |
| POST / PUT `/products(/:id)`          | product JSON with `images`             | product                                                                | 400 fields, 409 SKU taken        |
| PATCH `/products/:id/stock`           | `{ mode, value, reason }`              | product                                                                | 400 below 0 / bad reason         |
| PATCH `/admin/orders/:id/status`      | `{ status, note?, trackingNumber? }`   | order                                                                  | 400 invalid transition           |
| PATCH `/admin/users/:id/status`       | `{ isActive }`                         | user                                                                   | 404                              |
| PATCH `/admin/reviews/:id/visibility` | `{ isVisible }`                        | review                                                                 | 404                              |
| POST/PUT/DELETE `/admin/coupons`      | coupon JSON                            | coupon                                                                 | 400, 409 code taken              |
| DELETE `/categories/:id`              | –                                      | –                                                                      | 409 has products / children      |

## 3. Rules the UI must respect

| Rule (server)                                     | How the UI shows it                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------- |
| Order status follows a transition table           | Dropdown lists only `ORDER_TRANSITIONS[status]`; end states say so  |
| Shipping needs a tracking number                  | Required field (checked before sending)                             |
| Categories are max 2 levels                       | Parent dropdown lists only top-level categories, never itself       |
| A used product/coupon is deactivated, not deleted | Said in the confirm dialog                                          |
| Stock changes need a 3–100 character reason       | `stockSchema` + history in the dialog                               |
| Images: JPG/PNG/WEBP, ≤ 2 MB, ≤ 5                 | Checked in ImageUploader before uploading; the tile hides when full |
| Percentage coupons 1–90; compare-at > price       | Zod `refine` rules with the server's messages                       |

## 4. State decisions

| Data                  | Where                         | Why                                                         |
| --------------------- | ----------------------------- | ----------------------------------------------------------- |
| Lists, details, stats | page state via `useRequest`   | One page uses them at a time; nothing else needs them       |
| Filters               | page state                    | Reset to page 1 on change; debounced search                 |
| Form values           | React Hook Form               | Validation with Zod, server errors with `applyServerErrors` |
| Product images        | `ProductForm` state (not RHF) | They are objects managed by the uploader                    |
| Dialog open/close     | `editing` / `deleting` state  | `null` = closed, `{}` = new, a record = edit/delete         |

## 5. Error cases → what the user sees

| Case                            | UI                                                |
| ------------------------------- | ------------------------------------------------- |
| A list fails to load            | `LoadError` with the message + "Try again"        |
| Invalid form                    | Messages under the fields, no request             |
| 409 SKU / code / name taken     | Message under that field + toast                  |
| Delete refused (409)            | Toast with the server's reason, dialog stays open |
| Upload too big / wrong type     | Toast per file; other files still upload          |
| Invalid order transition (race) | Toast with the server message                     |
| Customer opens `/admin/...`     | Redirected to `/`                                 |

## 6. Tests (what proves it)

Every page: renders data, loading/empty/error states, filters + pagination send the right query, forms reject bad input **without a request** and send the right body on success, destructive actions need confirmation, the status dropdown offers only valid next states, image upload sends `multipart/form-data` with field `image`, CSV export creates a `text/csv` Blob and clicks a download link, recharts renders an SVG, and a customer is redirected away from every admin URL.
