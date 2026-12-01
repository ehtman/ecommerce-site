# Mind map – 13 Catalog

Following [00 – How to think (frontend)](00-how-to-think-frontend.md).

```mermaid
mindmap
  root((13 Catalog))
    Journeys
      Home → category tile → filtered shop
      Shop → search, filter, sort, page
      Card → product page → quantity
      Shared link / reload / Back keep filters
      Unknown product → friendly 404
    API
      GET /categories
      GET /products ?filters &page &limit
      GET /products/brands
      GET /products/:slug
    Routes
      Public: /shop
      Public: /product/:slug
      / becomes real
    State
      URL query string = filters
      Redux category: list status
      Redux ui: filterDrawerOpen
      Page state: products meta brands
    Components
      ProductCard ProductGrid
      FilterSidebar
      Pagination PriceTag RatingStars QuantitySelector
      useDebounce useDebouncedParam
    UI states
      skeletons
      empty + clear filters
      error + try again
      not found
      out of stock / only N left
    Tests
      MSW filters and pages fixtures
      fake timers for debounce
      URL changes + refetch
```

## 1. Users and journeys

| Actor             | Can                                                           | Must never                                      |
| ----------------- | ------------------------------------------------------------- | ----------------------------------------------- |
| Anyone (no login) | browse categories, search, filter, sort, page, open a product | see hidden (inactive) products                  |
| Customer          | the same (cart and wishlist arrive in branch 14)              | buy more than the stock or more than 10 (BR-04) |
| Admin             | the same pages (managing products arrives in branch 17)       | –                                               |

Key journey: _home → "Men" tile → `/shop?category=men` → "Price: low to high" → page 2 → opens a product → Back returns to page 2 with the same filters._

## 2. API contract (backend `products` and `categories` modules)

| Method + path          | Query / params                                                                                        | `data` on success                                     | Errors                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------- |
| GET `/categories`      | –                                                                                                     | `[{ _id, name, slug, parent, sortOrder, … }]`         | –                      |
| GET `/products`        | `keyword, category (slug), minPrice, maxPrice, rating, brand, inStock, isFeatured, sort, page, limit` | product cards + `meta: { page, limit, total, pages }` | – (bad values ignored) |
| GET `/products/brands` | –                                                                                                     | `['Nike', …]`                                         | –                      |
| GET `/products/:slug`  | slug                                                                                                  | full product, `category: { name, slug, parent }`      | 404 not found          |

`sort` ∈ `newest` (default), `popular`, `price_asc`, `price_desc`, `rating`. A category filter includes its sub-categories.

## 3. Rules the UI must respect

- R1 (BR-01): prices are whole rupees, shown as `Rs 1,200`.
- R2 (BR-04): quantity 1 … min(10, stock); no quantity at all when out of stock.
- R3: filters live in the URL; any filter change except the page resets to page 1.
- R4: typing (search, prices) is debounced: one request after a pause, not one per key.
- R5: an answer for an old URL must never replace the answer for the current one.
- R6: a 404 product is a normal screen, not a crash.

## 4. State decisions

| Data                         | Where                        | Why                                                  |
| ---------------------------- | ---------------------------- | ---------------------------------------------------- |
| filters, sort, page          | URL query string             | shareable, reload-safe, Back works                   |
| categories                   | Redux `category`             | home, shop, sidebar (later Navbar, admin) share them |
| filter drawer open           | Redux `ui.filterDrawerOpen`  | opened by one button, closed from inside the drawer  |
| products + meta, brands      | `useState` in the page       | only that page uses them                             |
| typed search / price (draft) | `useDebouncedParam`          | instant typing, delayed URL write                    |
| selected image, quantity     | `useState` in ProductDetails | reset by `key` when another product opens            |

## 5. Error cases → what the user sees

| Case                        | UI                                               |
| --------------------------- | ------------------------------------------------ |
| products loading            | skeleton cards, "Loading products…"              |
| no products for the filters | "No products found" + Clear filters              |
| list request failed         | "Could not load products" + message + Try again  |
| product slug unknown (404)  | "Product not found" + Back to shop               |
| product request failed      | "Could not load this product" + Try again        |
| categories / brands failed  | the tiles / brand filter are simply hidden       |
| out of stock                | red "Out of stock", no quantity, disabled button |
| low stock (≤ 5)             | amber "Only N left"                              |

## 6. Tests (what proves it)

See [the module guide](../modules/13-catalog.md#tests). 64 new tests (214 in total).
