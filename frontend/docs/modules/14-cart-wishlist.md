# Module 14 – Cart + wishlist

This branch lets a customer **fill a cart** and **save products for later**. Every number on the cart page comes from the server; the client only shows it. Concept: [14 – Async thunks and the server as the source of truth](../concepts/14-async-thunks-server-truth.md). Thinking: [mind map](../mind-maps/14-cart-wishlist.md).

Backend: the `cart` and `wishlist` modules (`shopease-learning`, branch 05 "cart-wishlist").

## What you can do after this branch

- Add a product to the cart from a product card (1 at a time) or the product page (chosen quantity)
- Change quantities in the cart (1–10, never more than the stock), remove a line, clear the cart
- See subtotal, shipping (free from Rs 5,000), total and a free-shipping progress bar, **as calculated by the server**
- See red messages on lines that became unavailable; checkout is blocked until they are removed
- Save/unsave products with the heart, see them at `/account/wishlist`, move them to the cart
- See live counts on the cart and wishlist icons in the Navbar
- As a guest, clicking "Add to cart" or the heart sends you to login and back

## Pages

| Page     | File                              | What it shows                                                                                           |
| -------- | --------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Cart     | `pages/customer/CartPage.jsx`     | lines (image, name, price each, line total, quantity, Remove), summary, Proceed to checkout, Clear cart |
| Wishlist | `pages/customer/WishlistPage.jsx` | grid of saved products with Move to cart / Remove                                                       |

Changed (branch 13 files): `components/product/ProductCard.jsx` (heart + Add to cart), `pages/public/ProductDetailPage.jsx` (Add to cart with quantity + wishlist button).

## Routes

| URL                 | Guard          | Layout                     | Page           |
| ------------------- | -------------- | -------------------------- | -------------- |
| `/cart`             | ProtectedRoute | MainLayout                 | CartPage       |
| `/account/wishlist` | ProtectedRoute | MainLayout → AccountLayout | WishlistPage   |
| `/checkout`         | (branch 15)    |                            | 404 until then |

## State shape

```js
{
  cart: {
    items: [{ product: { _id, name, slug, price, compareAtPrice, image, stock, isActive },
              quantity, lineTotal, issue: null | 'Out of stock' | 'Only 2 left in stock' | … }],
    itemCount, subtotal, shipping, total, hasIssues, freeShippingMin, // all from the server
    status: 'idle' | 'loading',  // fetchCart
    error: null | string,        // fetchCart failed
    updating: boolean,           // add/update/remove/clear running
  },
  wishlist: { productIds: string[], items: Product[], status: 'idle' | 'loading', updating: boolean },
}
```

| Action                                                               | Effect                                  |
| -------------------------------------------------------------------- | --------------------------------------- |
| `fetchCart` pending / rejected                                       | `status`, `error`                       |
| `addToCart`, `updateCartItem`, `removeCartItem`, `clearCart` pending | `updating = true`                       |
| any cart thunk fulfilled                                             | replace the cart with the server answer |
| change rejected                                                      | `updating = false`, cart unchanged      |
| `fetchWishlist` / `toggleWishlist` fulfilled                         | replace `productIds` + `items`          |
| `logout`, `fetchMe.rejected`                                         | both slices back to their initial state |

Selectors: `selectCart`, `selectCartCount`, `selectCartUpdating`, `selectWishlist`, `selectWishlistCount`, `selectIsInWishlist(id)`.

## Data flows

### Load after login, clear on logout

```mermaid
sequenceDiagram
  participant APP as App.jsx
  participant S as Redux
  participant API as API
  APP->>S: user changes → customerId = user._id (customers only)
  APP->>S: dispatch(fetchCart()), dispatch(fetchWishlist())
  S->>API: GET /cart, GET /wishlist
  API-->>S: cart, wishlist → Navbar badges show counts
  Note over S: logout() or fetchMe.rejected → cart + wishlist reset → badges gone
```

### Change a quantity

```mermaid
sequenceDiagram
  actor U as Customer
  participant CP as CartPage
  participant S as cartSlice
  participant API as PUT /cart/items/:id
  U->>CP: clicks "+"
  CP->>S: dispatch(updateCartItem({ productId, quantity: q + 1 }))
  S->>S: updating = true (all cart buttons disabled)
  S->>API: { quantity }
  alt 200
    API-->>S: full cart (new lineTotal, subtotal, shipping, total)
    S-->>CP: re-render with the server numbers; badge updates
  else 400 (limit / stock)
    API-->>S: { message: "Only 3 of X left in stock" }
    S-->>CP: unwrap throws → toast(message), cart unchanged
  end
```

### Guest clicks "Add to cart"

```mermaid
sequenceDiagram
  actor G as Guest
  participant PC as ProductCard
  participant H as useCustomerAction
  participant L as LoginPage
  G->>PC: Add to cart
  PC->>H: requireCustomer()
  H-->>G: navigate(/login?redirect=%2Fshop) (no request sent)
  G->>L: logs in → back on /shop, cart loaded
```

### Move to cart (wishlist)

`addToCart({ quantity: 1 })` first; **only if it worked** `toggleWishlist(id)` removes it. If the cart refuses (e.g. already 10), the product stays saved and the server message is shown.

## Files map (build order)

| Layer          | Files                                                                                                                       |
| -------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Uses (13)      | `formatPrice`/`thumb`, `MAX_CART_QTY`, `PriceTag`, `QuantitySelector` and the product route `/product/:slug` from branch 13 |
| API            | `src/api/shopApi.js` → `cartApi`, `wishlistApi`                                                                             |
| Mock API       | `tests/msw/fixtures/cart.js`, `tests/msw/handlers/cart.js`, one line in `tests/msw/handlers.js`                             |
| Store          | `store/slices/cartSlice.js`, `wishlistSlice.js`, `store/index.js`, `App.jsx` (load after login)                             |
| Pages          | `pages/customer/CartPage.jsx`, `WishlistPage.jsx`                                                                           |
| Routes         | `routes/AppRoutes.jsx` (`/cart`, `/account/wishlist`), `layouts/AccountLayout.jsx` (tab)                                    |
| Navbar         | `components/layout/Navbar.jsx` (`IconBadge`)                                                                                |
| Catalog wiring | `hooks/useCustomerAction.js`, `ProductCard.jsx`, `ProductDetailPage.jsx`                                                    |

## Tests

| File                                    | Covers                                                                                                                                           |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tests/unit/cartSlice.test.js`          | both slices: reducers, selectors, every thunk against the stateful mock, limit/stock errors, logout reset                                        |
| `tests/pages/CartPage.test.jsx`         | guest redirect, empty/error states, server totals shown as sent, +/−, limit and stock hints, issues block checkout, remove, clear, checkout link |
| `tests/pages/WishlistPage.test.jsx`     | guest redirect, empty state + tab, list, move to cart (badges), refused move, remove, errors                                                     |
| `tests/components/cartActions.test.jsx` | Navbar badges (guest/customer/admin, 99+), load after login, reset on logout, ProductCard + ProductDetailPage actions for guest/admin/customer   |

The mock API (`tests/msw/handlers/cart.js`) keeps an in-memory cart and wishlist and repeats the server's rules and messages. Call `resetCartMock()` in `beforeEach`, `seedCart([...])` / `seedWishlist([...])` to start from data.

Run: `npm test` · coverage: `npm run test:coverage` (gate 85% lines; ~99% in this branch).

## Try it (manual)

1. Start `_refserver` and `npm run dev`; register or log in as a customer.
2. `/shop` → "Add to cart" on a product: the cart badge shows 1. Watch the Network tab: `POST /cart/items` answers the whole cart.
3. `/cart` → press "+" until it stops: at 10 (or the stock) the hint explains why.
4. In Swagger, set a product's stock to 0 → reload `/cart`: the line turns red and checkout is disabled.
5. Heart a product → `/account/wishlist` → "Move to cart".
6. Log out: both badges disappear. Log in as admin: no icons at all.

## Exercises

1. Show a mini-cart drawer when "Add to cart" succeeds (which state is local, which global?).
2. Add a "Save for later" button on a cart line (cart → wishlist). Which two thunks run, in which order, and why?
3. Make the wishlist heart optimistic (see the concept doc). Test first.
4. Keep a guest cart in `localStorage` and merge it into the server cart after login. What can go wrong with prices?
