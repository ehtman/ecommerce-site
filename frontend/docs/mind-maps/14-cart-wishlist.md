# Mind map – 14 Cart + wishlist

Following [00 – How to think (frontend)](00-how-to-think-frontend.md).

```mermaid
mindmap
  root((14 Cart + wishlist))
    Journeys
      Customer adds from card or product page
      Changes quantities in the cart
      Saves for later, moves to cart
      Guest clicks add → login → back
      Logout → counts disappear
    API
      GET POST PUT DELETE /cart
      GET POST DELETE /wishlist/:id
      customer token only, admin 403
    Routes
      ProtectedRoute: /cart
      AccountLayout: /account/wishlist
    State
      cart: server cart + status updating error
      wishlist: productIds items status updating
      reset on logout and fetchMe.rejected
    Components
      Navbar IconBadge
      ProductCard heart + Add to cart
      ProductDetailPage qty + Add
      QuantitySelector limits
    Tests
      stateful MSW mock
      slices thunks
      totals as sent, limits, stock
      guest redirect, badges
```

## 1. Users and journeys

| Actor    | Can                                                                    | Must never                                     |
| -------- | ---------------------------------------------------------------------- | ---------------------------------------------- |
| Guest    | see the cart/heart buttons; clicking sends them to login and back      | have a cart (no API call is made)              |
| Customer | add, change (1–10, ≤ stock), remove, clear; save, remove, move to cart | see another user's cart after logout           |
| Admin    | –                                                                      | shop (no icons; buttons show a toast; API 403) |

Key journey: _guest on `/product/galaxy-phone` clicks "Add to cart" → `/login?redirect=%2Fproduct%2Fgalaxy-phone` → logs in → back on the product, cart + wishlist loaded → clicks again → badge shows 1._

## 2. API contract

| Method + path                   | Body                     | `data` on success       | Typical errors                                                          |
| ------------------------------- | ------------------------ | ----------------------- | ----------------------------------------------------------------------- |
| GET `/cart`                     | –                        | full cart               | 401, 403 (admin)                                                        |
| POST `/cart/items`              | productId, quantity 1–10 | full cart               | 400 "at most 10", "Only N of X left in stock", "X is out of stock"; 404 |
| PUT `/cart/items/:productId`    | quantity 1–10            | full cart               | 400 (same), 404 "Item not in cart"                                      |
| DELETE `/cart/items/:productId` | –                        | full cart               | 400 bad id                                                              |
| DELETE `/cart`                  | –                        | full (empty) cart       | –                                                                       |
| GET `/wishlist`                 | –                        | `{ productIds, items }` | 401, 403                                                                |
| POST `/wishlist/:productId`     | –                        | `{ productIds, items }` | 404 product not found                                                   |
| DELETE `/wishlist/:productId`   | –                        | `{ productIds, items }` | –                                                                       |

Full cart = `{ items: [{ product: { _id, name, slug, price, compareAtPrice, image, stock, isActive }, quantity, lineTotal, issue }], itemCount, subtotal, shipping, total, hasIssues, freeShippingMin }`.

## 3. Rules the UI must respect

- R1 (BR-04): at most 10 of one product, and never more than the stock. The selector stops there and says why.
- R2 (BR-02): shipping Rs 250 below Rs 5,000, free from Rs 5,000. **Shown from the server**, never computed.
- R3: lines with an `issue` are red; `hasIssues` disables "Proceed to checkout".
- R4: cart and wishlist load after login and are wiped on logout / dead token.
- R5: only customers shop. Guests → login with redirect back; admins → toast.

## 4. State decisions

| Data                         | Where                  | Why                                               |
| ---------------------------- | ---------------------- | ------------------------------------------------- |
| cart (server copy)           | Redux `cart`           | Navbar, cards, product page, cart, wishlist       |
| saved product ids + cards    | Redux `wishlist`       | every card's heart + Navbar count + wishlist page |
| quantity on the product page | `useState` in the page | only that page                                    |
| "clear cart?" dialog open    | `useState` in CartPage | only that page                                    |

## 5. Error cases → what the user sees

| Case                              | UI                                                     |
| --------------------------------- | ------------------------------------------------------ |
| too many / not enough stock (400) | toast with the server's message; cart unchanged        |
| product gone (404)                | toast "Product not found"                              |
| cart cannot load (500 / offline)  | "Could not load your cart" + Try again                 |
| a line became unavailable         | red line message, checkout disabled until removed      |
| move to cart refused              | toast; the product stays in the wishlist               |
| token expired mid-action (401)    | session-ended toast + logout (branch 11); slices reset |

## 6. Tests (what proves it)

See [the module guide](../modules/14-cart-wishlist.md#tests).
