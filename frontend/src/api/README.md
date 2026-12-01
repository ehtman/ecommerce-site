# src/api/

How the client talks to the server. Pages and thunks call these functions; they never use Axios or URLs directly.
Concept: [06 – Talking to the API](../../docs/concepts/06-talking-to-the-api-axios.md).

| File                | What it does                                                                                                                                                                       | Used by                                                      |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `axios.js`          | The shared Axios instance (base URL, timeout), `setupInterceptors()` (token header, body unwrapping, error shape, 401 → logout) and `toApiError()`                                 | every API module, `main.jsx`, tests                          |
| `authApi.js`        | `authApi` (register, login, adminLogin, googleLogin, logout, me, verifyEmail, resendVerification, forgotPassword, resetPassword) and `userApi` (`updateProfile`, `changePassword`) | `authSlice`, `EmailPages`, `UnverifiedBanner`, `ProfilePage` |
| `shopApi.js`        | `addressApi` (list, create, update, remove, setDefault) for `/api/addresses`. Later branches append `categoryApi`, `cartApi`, `wishlistApi`, `orderApi`, `couponApi`, `paymentApi` | `AddressesPage`, `AddressForm`                               |
| `sessionExpired.js` | `createSessionExpiredHandler(store)`: logs out + one "session ended" toast when the server answers 401                                                                             | `main.jsx`, tests                                            |

Every function resolves to `{ success, message, data }` or rejects with `{ status, message, errors }`.
Later branches add `productApi`/`categoryApi` (13), more objects in `shopApi.js` (14–15), `reviewApi` (16), `adminApi` (17).
