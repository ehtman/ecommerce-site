# Module 13 – Catalog

The store finally has products. This branch adds the **home page with real data**, the **shop page** (search, filters, sort, pagination, all kept in the URL) and the **product page**.

New ideas: [12 – The URL as state, and debouncing](../concepts/12-url-state-and-debouncing.md) and [13 – Data fetching and UI states](../concepts/13-data-fetching-and-ui-states.md). The thinking: [mind map 13](../mind-maps/13-catalog.md).

## What you can do after this branch

- See category tiles, featured products and new arrivals on the home page
- Browse `/shop`: search by name, filter by category (incl. sub-categories), price, rating, brand and stock, sort, and move between pages
- Reload, bookmark or share any filtered shop URL; Back undoes the last filter
- Open a product: gallery, price and discount, stock status, quantity (max 10 and max the stock), description, specifications, related products
- See friendly screens for "no products", errors (with Try again) and unknown products (404)

Not yet: add to cart / wishlist (buttons are visible but disabled – branch 14), reviews (placeholder – branch 16).

## Pages

| Page           | File                                 | What it shows                                                                               |
| -------------- | ------------------------------------ | ------------------------------------------------------------------------------------------- |
| Home           | `pages/public/HomePage.jsx`          | Hero + CTA, category tiles, featured products, new arrivals, benefits                       |
| Shop           | `pages/public/ShopPage.jsx`          | Breadcrumb, title, count, search, sort, sidebar/drawer, grid, pagination                    |
| Product detail | `pages/public/ProductDetailPage.jsx` | Gallery, info, stock, quantity, disabled cart/wishlist, specs, reviews placeholder, related |

## Routes

| URL              | Guard | Layout     | Page              |
| ---------------- | ----- | ---------- | ----------------- |
| `/`              | –     | MainLayout | HomePage (real)   |
| `/shop?…filters` | –     | MainLayout | ShopPage          |
| `/product/:slug` | –     | MainLayout | ProductDetailPage |

Query parameters of `/shop` (all optional, all sent to `GET /api/products`):

| Param                   | Example     | Set by                                   |
| ----------------------- | ----------- | ---------------------------------------- |
| `keyword`               | `shoes`     | search box (debounced)                   |
| `category`              | `men`       | sidebar, home tiles, breadcrumb          |
| `minPrice` / `maxPrice` | `1000`      | sidebar price boxes (debounced)          |
| `rating`                | `4`         | sidebar radio buttons                    |
| `brand`                 | `Nike`      | sidebar select                           |
| `inStock`               | `true`      | sidebar checkbox                         |
| `sort`                  | `price_asc` | sort menu (default `newest`)             |
| `page`                  | `2`         | pagination (removed on any other change) |

## State shape (new parts)

```js
{
  category: {
    list: [{ _id, name, slug, description, parent: null | parentId, sortOrder, image? }],
    status: 'idle' | 'loading' | 'loaded',
  },
  ui: { mobileMenuOpen: boolean, filterDrawerOpen: boolean },
}
```

| Action                  | Effect                                    |
| ----------------------- | ----------------------------------------- |
| `fetchCategories()`     | skipped unless `status === 'idle'`        |
| … `.pending`            | `status = 'loading'`                      |
| … `.fulfilled`          | `list = payload`, `status = 'loaded'`     |
| … `.rejected`           | `status = 'idle'` (a later page retries)  |
| `setFilterDrawer(bool)` | open/close the shop's phone filter drawer |

Selectors/helpers: `selectCategories`, `selectCategoryStatus`, `topCategories(list)`, `childCategories(list, parentId)`, `selectFilterDrawerOpen`.

## Data flows

### Changing a filter

```mermaid
sequenceDiagram
  actor U as User
  participant FS as FilterSidebar
  participant SP as ShopPage
  participant R as Router (URL)
  participant API as GET /api/products
  U->>FS: clicks "4★ & up"
  FS->>SP: setParam('rating', '4')
  SP->>R: setParams(?rating=4)  (page removed)
  R-->>SP: re-render, query = "rating=4"
  SP->>SP: loading (result.key ≠ requestKey) → skeletons
  SP->>API: GET /products?limit=12&rating=4
  alt 200
    API-->>SP: { data, meta }
    SP->>U: grid + "N products" + pagination
  else error
    API-->>SP: { message }
    SP->>U: "Could not load products" + Try again
  end
```

### Searching (debounced)

```mermaid
sequenceDiagram
  actor U as User
  participant Box as Search box (draft)
  participant H as useDebouncedParam
  participant R as URL
  U->>Box: types "b", "bo", "boo", "boot"
  Box->>H: draft changes (timer restarts each time)
  Note over H: 400 ms without typing
  H->>R: setParam('keyword', 'boot')
  R-->>U: title "Results for “boot”", one request, new grid
```

### Product page

```mermaid
sequenceDiagram
  participant P as ProductDetailPage
  participant API as API
  P->>P: skeleton
  P->>API: GET /products/:slug
  alt 200
    API-->>P: product (category populated)
    P->>P: <ProductDetails key={product._id}/>
    P->>API: GET /products?category=<slug>&limit=5
    API-->>P: related (without this product, max 4)
  else 404
    P->>P: "Product not found" + Back to shop
  else other error
    P->>P: message + Try again
  end
```

## Files map (build order)

| Layer      | Files                                                                                                                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Utils      | `utils/constants.js` (catalog section), `utils/format.js` (`formatPrice`, `discountPercent`, `thumb`)                                                                                                                        |
| API        | `api/productApi.js` (`productApi`), `api/shopApi.js` (`categoryApi`)                                                                                                                                                         |
| Store      | `store/slices/categorySlice.js`, `uiSlice.js` (`filterDrawerOpen`), `store/index.js`                                                                                                                                         |
| Hooks      | `hooks/useDebounce.js` (`useDebounce`, `useDebouncedParam`)                                                                                                                                                                  |
| Components | `common/PriceTag`, `RatingStars`, `QuantitySelector`, `Pagination`; `product/ProductCard`, `ProductGrid`, `FilterSidebar`                                                                                                    |
| Pages      | `pages/public/HomePage.jsx`, `ShopPage.jsx`, `ProductDetailPage.jsx`                                                                                                                                                         |
| Routing    | `routes/AppRoutes.jsx`, Navbar "Shop" link                                                                                                                                                                                   |
| Tests      | `tests/msw/fixtures/catalog.js`, `tests/msw/handlers/catalog.js`, `tests/unit/catalog.test.js`, `tests/unit/useDebounce.test.jsx`, `tests/components/catalog.test.jsx`, `tests/pages/{Home,Shop,ProductDetail}Page.test.jsx` |

## Tests

| File                                     | Covers                                                                                                                                                                              |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/unit/catalog.test.js`             | price helpers, category slice (reducers, load once, retry after failure, tree helpers), drawer flag, API clients                                                                    |
| `tests/unit/useDebounce.test.jsx`        | fake timers: no update before the delay, timer restarts, default delay; `useDebouncedParam` commits once and follows outside URL changes                                            |
| `tests/components/catalog.test.jsx`      | PriceTag, RatingStars, QuantitySelector limits, Pagination window/current/disabled, ProductCard, ProductGrid skeletons, FilterSidebar (tree, every filter, debounced prices, clear) |
| `tests/pages/HomePage.test.jsx`          | category tiles, featured + new arrivals, no featured products, errors                                                                                                               |
| `tests/pages/ShopPage.test.jsx`          | skeletons → results, pagination + URL + refetch, URL start state, sort, sidebar filters, debounced price (one request), search, empty + clear, error + retry, drawer                |
| `tests/pages/ProductDetailPage.test.jsx` | skeleton → details, quantity ≤ stock and ≤ 10, out of stock, gallery, reviews placeholder, related + key reset, 404, error + retry                                                  |

The MSW product handler really filters, sorts and pages 15 fixture products, so tests prove both "the URL changed" and "the right products arrived". All 150 branch-11 tests still pass unchanged (214 tests in total, ~99% line coverage).

## Try it (manual)

1. Start the API and `npm run dev` ([setup guide](../guides/setup-local.md)).
2. Home → click a category tile → you land on `/shop?category=…`.
3. Type in the search box and watch the Network tab: one request after you stop typing.
4. Pick a rating and "Price: low to high", go to page 2, then press Back twice.
5. Copy the URL into a new tab: the same results.
6. Open a product with low stock: the + button stops at the stock. Open `/product/nope` → "Product not found".
7. DevTools → Network → "Offline", change a filter → error + Try again.

## Exercises

1. Add a "Featured only" checkbox to the sidebar (`?isFeatured=true`). Which tests change?
2. Show the active filters as removable chips above the grid ("Men ✕", "4★ & up ✕").
3. Move the search box into the Navbar so it works from every page (submit → `/shop?keyword=…`).
4. Replace the numbered pagination with a "Load more" button. What happens to Back and shared links?
5. Cache the last 5 product lists in a `Map` keyed by the query string, so Back shows results instantly.
