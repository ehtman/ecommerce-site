# src/store/slices/

| File               | State                                                                       | Actions / thunks                                                                                                                | Selectors                                                                                              |
| ------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `authSlice.js`     | `{ user, token, status }` with status `'idle'`, `'checking'` or `'loading'` | thunks `login`, `register`, `adminLogin`, `googleLogin`, `fetchMe`; actions `logout`, `setUser`, `setToken`; thunk `logoutUser` | `selectCurrentUser`, `selectAuthStatus`                                                                |
| `uiSlice.js`       | `{ mobileMenuOpen, filterDrawerOpen }`                                      | `setMobileMenu(bool)`, `setFilterDrawer(bool)` (13)                                                                             | `selectMobileMenuOpen`, `selectFilterDrawerOpen`                                                       |
| `categorySlice.js` | `{ list, status }` with status `'idle'`, `'loading'` or `'loaded'` (13)     | thunk `fetchCategories` (runs only when `idle`: loaded once per visit)                                                          | `selectCategories`, `selectCategoryStatus`; helpers `topCategories(list)`, `childCategories(list, id)` |

Later branches add `cartSlice` and `wishlistSlice` (14), `checkoutSlice` (15).
