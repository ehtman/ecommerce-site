# tests/

Vitest + Testing Library + user-event + jsdom + MSW. Concept: [09 – Frontend testing](../docs/concepts/09-frontend-testing.md).

```bash
npm test                # all tests once
npm run test:watch      # re-run on save
npm run test:coverage   # + coverage report in coverage/ (fails under 85% lines)
npx vitest run tests/pages/LoginPage.test.jsx   # one file
```

| Path                               | What it holds                                                                                                                                                                                                                            |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `setup.js`                         | Runs before every file: jest-dom matchers, MSW start/reset/stop, cleanup (DOM, toasts, localStorage), `matchMedia` polyfill                                                                                                              |
| `msw/fixtures.js`                  | Fake users/tokens shaped like the real API, `loggedInAs(user)` preloaded state                                                                                                                                                           |
| `msw/handlers.js`                  | The mock API: one handler per auth endpoint, `ok()` / `fail()` envelope helpers **with CORS headers**, the preflight handler                                                                                                             |
| `msw/handlers/account.js`          | Branch 12 mock API: profile, password and a **stateful** `/addresses` "database" (`resetAccountDb()`, `accountDb()`)                                                                                                                     |
| `msw/fixtures/account.js`          | Branch 12 data: `makeAddress()`, `initialAddresses()`, `NEW_CUSTOMER_TOKEN`, `newAddressInput`                                                                                                                                           |
| `msw/server.js`                    | `setupServer(...handlers)` for Node                                                                                                                                                                                                      |
| `helpers/renderWithProviders.jsx`  | `renderWithProviders(ui, { route, preloadedState })` and `renderApp(route)`: fresh store, real interceptors, MemoryRouter, Toaster; `currentPath()`                                                                                      |
| `unit/validators.test.js`          | Zod schemas                                                                                                                                                                                                                              |
| `unit/utils.test.js`               | format, redirect, storage helpers                                                                                                                                                                                                        |
| `unit/authSlice.test.js`           | auth + ui slices, thunks against MSW, token persistence                                                                                                                                                                                  |
| `unit/axios.test.js`               | interceptors (header, unwrap, errors, CORS, 401 rules, eject), session handler                                                                                                                                                           |
| `components/common.test.jsx`       | common components                                                                                                                                                                                                                        |
| `components/auth.test.jsx`         | AuthCard, PasswordInput, GoogleButton (hidden)                                                                                                                                                                                           |
| `components/layout.test.jsx`       | Navbar, UnverifiedBanner, Footer, AdminLayout, AccountLayout                                                                                                                                                                             |
| `pages/LoginPage.test.jsx`         | customer login + admin login pages                                                                                                                                                                                                       |
| `pages/LoginPage.google.test.jsx`  | Google sign-in with mocked constants + Google button                                                                                                                                                                                     |
| `pages/RegisterPage.test.jsx`      | register page                                                                                                                                                                                                                            |
| `pages/EmailPages.test.jsx`        | verify, forgot, reset pages                                                                                                                                                                                                              |
| `pages/OtherPages.test.jsx`        | home, profile, 404, admin dashboard                                                                                                                                                                                                      |
| `unit/accountValidators.test.js`   | account constants + profile/password/address schemas                                                                                                                                                                                     |
| `components/account.test.jsx`      | Select, Textarea, Checkbox, AddressForm                                                                                                                                                                                                  |
| `pages/ProfilePage.test.jsx`       | profile editing + change password (fresh token)                                                                                                                                                                                          |
| `pages/AddressesPage.test.jsx`     | addresses list, add/edit/delete, default switching, limit, states                                                                                                                                                                        |
| `routes/accountRoutes.test.jsx`    | `/account/addresses` guard, account tabs, expired token                                                                                                                                                                                  |
| `msw/fixtures/catalog.js`          | Branch 13: categories (two levels), 15 products, `productDetail(p)`, brands                                                                                                                                                              |
| `msw/handlers/catalog.js`          | Branch 13: `/categories`, `/products` (really filters, sorts, pages), `/products/brands`, `/products/:slug` (404). Own helpers (no circular import)                                                                                      |
| `unit/catalog.test.js`             | price helpers, category slice, drawer flag, product/category API clients                                                                                                                                                                 |
| `unit/useDebounce.test.jsx`        | `useDebounce` + `useDebouncedParam` with **fake timers**                                                                                                                                                                                 |
| `components/catalog.test.jsx`      | PriceTag, RatingStars, QuantitySelector, Pagination, ProductCard, ProductGrid, FilterSidebar                                                                                                                                             |
| `pages/HomePage.test.jsx`          | home: category tiles, featured + new arrivals, empty and error states                                                                                                                                                                    |
| `pages/ShopPage.test.jsx`          | shop: URL-driven filters, sort, search and pagination with refetch; empty, error + retry, drawer                                                                                                                                         |
| `pages/ProductDetailPage.test.jsx` | product: details, stock states, quantity limits, gallery, related, 404, error + retry                                                                                                                                                    |
| `msw/fixtures/cart.js`             | Branch 14: products (normal, low stock, sold out), `cartView()` = the server's cart maths, `wishlistView()`                                                                                                                              |
| `msw/handlers/cart.js`             | Branch 14: stateful cart/wishlist mock; `resetCartMock`, `seedCart`, `seedWishlist`; opt-in `cartCatalogReads` (`/products` for its own products, used by `cartActions.test.jsx`)                                                        |
| `unit/cartSlice.test.js`           | cart + wishlist slices and thunks                                                                                                                                                                                                        |
| `pages/CartPage.test.jsx`          | cart page: totals as sent by the server, limits, stock, remove, clear, checkout                                                                                                                                                          |
| `pages/WishlistPage.test.jsx`      | wishlist page: move to cart, remove, errors                                                                                                                                                                                              |
| `components/cartActions.test.jsx`  | Navbar badges, load after login / reset on logout, ProductCard + ProductDetailPage actions                                                                                                                                               |
| `msw/fixtures/orders.js`           | Branch 15: addresses, cart, coupon preview, `makeOrder()`, 12 orders, Stripe URL                                                                                                                                                         |
| `msw/handlers/orders.js`           | Branch 15: stateful mock of `/coupons/validate`, `/orders`, `/payments` (`orderHandlers`) + opt-in `/addresses`, `/cart` copies sharing its db (`checkoutStoreHandlers`, used by the checkout tests); `resetOrdersDb()` for `beforeEach` |
| `unit/checkout.test.js`            | checkoutSlice + persistence, coupon schema, payment helpers, `redirectToPayment`                                                                                                                                                         |
| `components/order.test.jsx`        | OrderParts + StatusBadge                                                                                                                                                                                                                 |
| `pages/CheckoutPage.test.jsx`      | checkout wizard (COD), coupons, 403/409, refresh                                                                                                                                                                                         |
| `pages/CheckoutPage.card.test.jsx` | card flow with mocked `CARD_ENABLED` and stubbed `window.location`                                                                                                                                                                       |
| `pages/OrderPages.test.jsx`        | success page polling (fake timers), orders list, order detail, nav links                                                                                                                                                                 |
| `routes/guards.test.jsx`           | every guard × visitor type, start-up with saved/expired token, 401 mid-session                                                                                                                                                           |

Override one endpoint in a single test:

```js
server.use(http.post(url('/auth/login'), () => fail(429, 'Too many requests')));
```

Branch 16 (reviews):

| Path                                | What it holds                                                                                                           |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `msw/fixtures/reviews.js`           | `reviewProduct`, 7 `otherReviews` (2 pages), `myReview`, the server's eligibility `REASONS`                             |
| `msw/handlers/reviews.js`           | `reviewHandlers` (spread into `handlers.js`), an in-memory `reviewsDb` that recalculates the rating, `resetReviewsDb()` |
| `unit/reviews.test.js`              | `reviewSchema`, `reviewApi`                                                                                             |
| `components/RatingStars.test.jsx`   | display mode + keyboard-accessible input mode                                                                           |
| `components/ReviewSection.test.jsx` | the review flows on `/product/:slug` for guest, admin and customers                                                     |
