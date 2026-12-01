# src/utils/

Plain JavaScript helpers (no React). Easy to unit test.

| File            | Exports                                                                                                            | Used by                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------- |
| `constants.js`  | `API_URL`, `GOOGLE_CLIENT_ID`, `CARD_ENABLED`, `ROLES`, `TOKEN_STORAGE_KEY`, `REQUEST_TIMEOUT_MS`, `PASSWORD_HINT` | everywhere                    |
| `validators.js` | Zod schemas: `loginSchema`, `registerSchema`, `forgotSchema`, `resetSchema`                                        | auth pages                    |
| `format.js`     | `formatDate`, `applyServerErrors`                                                                                  | pages                         |
| `storage.js`    | `loadToken`, `saveToken`, `clearToken` (safe when storage is blocked)                                              | `authSlice`, `store/index.js` |
| `redirect.js`   | `safeRedirect` (open-redirect protection)                                                                          | guards, Login/Register pages  |

Later: profile/address schemas (12), `formatPrice`, `thumb`, `discountPercent` (13), product/coupon schemas (17).
