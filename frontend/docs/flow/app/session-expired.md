# Session expired (401 handling) – any API call while logged in

Every request goes through the shared Axios instance. When the server answers 401 to a request sent while the store holds a token, the app logs out locally and shows one "session ended" toast. Since branch 14 the same `logout` action also empties the cart and wishlist slices, so the previous user's data never stays on screen. A 401 with no token (for example a wrong password on a login form) or from `PUT /users/password` is passed to the page unchanged.

```mermaid
flowchart TD
    A["Any api call<br/>e.g. authApi.me, cartApi.add, wishlistApi.get"] --> B["api/axios.js request interceptor<br/>reads store.getState auth.token"]
    B --> C{"token in store?"}
    C -->|Yes| C1["config.headers.Authorization = Bearer token"]
    C -->|No| C2["sent without Authorization"]
    C1 --> D["METHOD /api/...<br/>Backend: see docs in backend repo"]
    C2 --> D
    D --> E{"2xx response?"}
    E -->|Yes| OK["response interceptor returns res.data<br/>envelope success, message, data"]
    E -->|No| F["response interceptor error handler<br/>toApiError err"]
    F --> F1["status = err.response.status<br/>message = server message, else Request timed out or Network error<br/>errors = server errors or empty list"]
    F1 --> G{"status is 401?"}
    G -->|No| REJ["Promise.reject apiError<br/>caller catch shows toast or field errors"]
    G -->|Yes| H{"store had auth.token?"}
    H -->|"No, e.g. wrong password on login"| REJ
    H -->|Yes| I{"err.config.url is /users/password?"}
    I -->|Yes| REJ
    I -->|No| J["onUnauthorized<br/>createSessionExpiredHandler store<br/>api/sessionExpired.js"]
    J --> K["store.dispatch logout<br/>authSlice: user null, token null, status idle"]
    K --> K2["cartSlice and wishlistSlice listen to logout<br/>reset to initial state, badges disappear"]
    K2 --> L["persistToken subscriber<br/>clearToken removes localStorage token"]
    L --> M["Guards re-render<br/>ProtectedRoute to /login?redirect=..., AdminRoute to /admin/login"]
    J --> N["toast.error Your session has ended. Please log in again.<br/>fixed id session, so only one toast"]
    N --> REJ
```

**Files involved:** `src/main.jsx` (wires `setupInterceptors(store, createSessionExpiredHandler(store))`), `src/api/axios.js` (request/response interceptors, toApiError, ROUTES_WHERE_401_IS_NOT_A_LOGOUT), `src/api/sessionExpired.js` (SESSION_ENDED_MESSAGE, logout + toast), `src/store/slices/authSlice.js` (logout reducer), `src/store/slices/cartSlice.js` and `src/store/slices/wishlistSlice.js` (reset on logout), `src/store/index.js` (persistToken), `src/utils/storage.js` (clearToken), `src/routes/guards.jsx` (redirect after logout).
