# src/api/

How the client talks to the server. Pages and thunks call these functions; they never use Axios or URLs directly.
Concept: [06 – Talking to the API](../../docs/concepts/06-talking-to-the-api-axios.md).

| File                | What it does                                                                                                                                                                                      | Used by                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `axios.js`          | The shared Axios instance (base URL, timeout), `setupInterceptors()` (token header, body unwrapping, error shape, 401 → logout) and `toApiError()`                                                | every API module, `main.jsx`, tests                          |
| `authApi.js`        | `authApi` (register, login, adminLogin, googleLogin, logout, me, verifyEmail, resendVerification, forgotPassword, resetPassword) and `userApi` (`updateProfile`, `changePassword`)                | `authSlice`, `EmailPages`, `UnverifiedBanner`, `ProfilePage` |
| `sessionExpired.js` | `createSessionExpiredHandler(store)`: logs out + one "session ended" toast when the server answers 401                                                                                            | `main.jsx`, tests                                            |
| `productApi.js`     | `productApi` (list with filters/sort/page → `data` + `meta`, getBySlug, brands) – branch 13                                                                                                       | HomePage, ShopPage, ProductDetailPage                        |
| `shopApi.js`        | `addressApi` (list, create, update, remove, setDefault) for `/api/addresses` (12); `categoryApi.list` (13). Later branches append `cartApi`, `wishlistApi`, `orderApi`, `couponApi`, `paymentApi` | `AddressesPage`, `AddressForm`, `categorySlice`              |

Every function resolves to `{ success, message, data }` or rejects with `{ status, message, errors }`.
Later branches add cart/wishlist/order APIs in `shopApi.js` (14–15), `reviewApi` (16), `adminApi` (17).
