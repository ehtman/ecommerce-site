# src/store/

Global state with Redux Toolkit. Concept: [05 – Redux Toolkit](../../docs/concepts/05-redux-toolkit-state.md).

| File                          | What it does                                                                                                                                                                                                                            |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.js`                    | `setupStore(preloadedState)` builds a store with all slices; `persistToken(store)` keeps `localStorage.token` in sync; `persistCheckout(store)` (15) keeps `sessionStorage.checkout` in sync; the default export is the app's one store |
| [`slices/`](slices/README.md) | One file per slice of state                                                                                                                                                                                                             |

State shape in branch 11: `{ auth: { user, token, status }, ui: { mobileMenuOpen } }`.
Branch 13 adds `category: { list, status }` and `ui.filterDrawerOpen`.

Branch 14 adds `cart` (the server's cart + `status`, `error`, `updating`) and `wishlist` (`productIds`, `items`, `status`, `updating`). See [docs/modules/14-cart-wishlist.md](../../docs/modules/14-cart-wishlist.md#state-shape).

Branch 15 adds `checkout: { step, addressId, paymentMethod, note, couponCode }` (kept in `sessionStorage` by `persistCheckout`).
