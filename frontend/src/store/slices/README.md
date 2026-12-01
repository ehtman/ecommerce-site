# src/store/slices/

| File           | State                                                                       | Actions / thunks                                                                                                                | Selectors                               |
| -------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `authSlice.js` | `{ user, token, status }` with status `'idle'`, `'checking'` or `'loading'` | thunks `login`, `register`, `adminLogin`, `googleLogin`, `fetchMe`; actions `logout`, `setUser`, `setToken`; thunk `logoutUser` | `selectCurrentUser`, `selectAuthStatus` |
| `uiSlice.js`   | `{ mobileMenuOpen }`                                                        | `setMobileMenu(bool)`                                                                                                           | `selectMobileMenuOpen`                  |

Later branches add `categorySlice` (13), `cartSlice` and `wishlistSlice` (14), `checkoutSlice` (15).
