# 14 – Async thunks and the server as the source of truth

Branch 14 (cart + wishlist) is the first place where **many components change the same server data**: product cards, the product page, the cart page, the wishlist page and the Navbar badges. Two ideas keep that simple: **async thunks** and **"the server is the source of truth"**.

## 1. Async thunks, step by step

A Redux reducer must be a pure, instant function: no waiting, no network. But adding to the cart _is_ a network call. A **thunk** is the place for that async work.

`createAsyncThunk('cart/add', payloadCreator)` gives us an action creator `addToCart(arg)`. Dispatching it:

```mermaid
sequenceDiagram
  participant C as Component
  participant S as Store (cartSlice)
  participant API as cartApi → server
  C->>S: dispatch(addToCart({ productId, quantity }))
  S->>S: cart/add/pending → updating = true (buttons disabled)
  S->>API: POST /cart/items
  alt 200
    API-->>S: { data: fullCart }
    S->>S: cart/add/fulfilled → REPLACE cart with data, updating = false
    S-->>C: .unwrap() resolves → toast "Added to cart"
  else 400 / 404 / 403
    API-->>S: { status, message }
    S->>S: cart/add/rejected → updating = false (cart unchanged)
    S-->>C: .unwrap() throws → toast(err.message)
  end
```

| Piece                          | Where in our code                           | Why                                                                       |
| ------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------- |
| `pending`                      | `updating = true` / `status = 'loading'`    | disable buttons so nobody double-clicks a request                         |
| `fulfilled`                    | `saveServerCart` replaces the whole cart    | one reducer serves all five cart thunks because every route answers alike |
| `rejected` + `rejectWithValue` | `{ status, message, errors }` from axios.js | the page shows the server's own words                                     |
| `.unwrap()`                    | pages and cards                             | turns the result back into a normal promise for `try/catch`               |
| `getState()` in a thunk        | `toggleWishlist` reads `productIds` first   | decide "add or remove?" from the current state                            |
| `extraReducers` on `logout`    | both slices reset to their initial state    | the next person on this computer never sees the old cart                  |

## 2. The server is the source of truth

The cart in Redux is **a copy of the server's last answer**, nothing more. The client never:

- multiplies price × quantity (the server sends `lineTotal`)
- adds up a subtotal, decides the shipping fee or computes the total
- decides whether stock is enough (the server answers 400 with a clear message)

Why so strict?

1. **Prices change.** The product price can change while the cart sits in a browser tab. The server always uses _today's_ price.
2. **Stock changes.** Someone else may buy the last item. The server marks the line with an `issue` ("Only 2 left in stock") and sets `hasIssues`, so the page can block checkout.
3. **The browser is not trusted.** Anything computed in the browser can be edited in DevTools. The server recomputes everything when the order is placed (branch 15) anyway; showing its numbers means the customer never gets a surprise.
4. **One code path.** Add, update, remove and clear all return the full cart, so the UI has exactly one way to update: replace.

The client still checks limits **for comfort**: the `QuantitySelector` stops at `min(10, stock)` and explains why ("Limit: 10 per product", "Only 3 in stock"). That is UX, not security; the server repeats the check and its error message wins.

> Test that proves it: `tests/pages/CartPage.test.jsx` → "shows the SERVER numbers as they are" sends deliberately odd totals (subtotal 5,000, shipping 99, total 1,234) and expects the page to show exactly those.

## 3. Pessimistic vs optimistic updates

We wait for the server before changing the screen (**pessimistic** update). An **optimistic** update would change the screen first and roll back on error. Optimistic feels faster, but for money and stock the honest answer matters more than 200 ms. A heart icon (wishlist) would be a fine candidate for an optimistic update; try it as an exercise.

## Exercises

1. Make the wishlist heart optimistic: flip `productIds` in `toggleWishlist.pending`, undo it in `rejected`. Write the failing test first.
2. Debounce the cart's "+" button so five quick clicks send one `PUT` with the final quantity.
3. Why does `App.jsx` depend on `user._id` and not on `user`? What would happen after a profile edit otherwise?
