# App startup and session restore – app load (any URL)

When the browser opens any page, the store reads a saved JWT from localStorage. If there is one, `App.jsx` asks the server who it belongs to (`GET /api/auth/me`) while the route guards show a spinner. This runs for every visitor. In development, StrictMode may send `/auth/me` twice. Since branch 14, a restored CUSTOMER session also loads the cart and wishlist, and a failed restore resets both slices.

```mermaid
flowchart TD
    A["Browser opens any URL<br/>index.html loads src/main.jsx"] --> B["import store<br/>store/index.js setupStore"]
    B --> C["configureStore auth, ui, category, cart, wishlist<br/>authSlice.js initialAuthState, cart and wishlist initial states"]
    C --> D["loadToken<br/>utils/storage.js<br/>localStorage key token, null if storage blocked"]
    D --> E{"Saved token?"}
    E -->|No| F["auth = user null, token null<br/>status idle"]
    E -->|Yes| G["auth = user null, token<br/>status checking"]
    F --> PT["persistToken store<br/>store/index.js subscribes to token changes"]
    G --> PT
    PT --> SI["setupInterceptors store, createSessionExpiredHandler store<br/>main.jsx, api/axios.js"]
    SI --> RN["createRoot render<br/>StrictMode, GoogleOAuthProvider only if GOOGLE_CLIENT_ID,<br/>Provider store, BrowserRouter, App"]
    RN --> APP["App.jsx<br/>isChecking = selectAuthStatus is checking"]
    APP --> CK{"isChecking?"}
    CK -->|No| RT["Suspense + AppRoutes render<br/>guards decide with user null"]
    CK -->|Yes| SP["Guards render FullPageSpinner<br/>while status is checking"]
    SP --> FM["useEffect: dispatch fetchMe<br/>authSlice.js callApi authApi.me"]
    FM --> AX["api/axios.js request interceptor<br/>Authorization Bearer token"]
    AX --> API["GET /api/auth/me<br/>Backend: see docs in backend repo"]
    API --> OKQ{"2xx response?"}
    OKQ -->|Yes| S1["response interceptor returns res.data<br/>callApi returns data = user"]
    S1 --> S2["fetchMe.fulfilled<br/>user = payload, status idle"]
    S2 --> S3["Guards re-render with user<br/>requested page shown"]
    S2 --> CU{"user.role is customer?<br/>App.jsx customerId effect"}
    CU -->|Yes| CW["dispatch fetchCart + fetchWishlist<br/>see app/load-cart-and-wishlist.md"]
    CU -->|"No, admin"| CN["Nothing loaded"]
    OKQ -->|No| E1["response interceptor<br/>toApiError status, message, errors"]
    E1 --> E2{"status 401 and token held<br/>and url not /users/password?"}
    E2 -->|Yes| E3["onUnauthorized<br/>api/sessionExpired.js<br/>dispatch logout + toast.error session has ended"]
    E2 -->|"No, e.g. timeout, network error, 500"| E4["Promise.reject apiError"]
    E3 --> E4
    E4 --> E5["fetchMe.rejected<br/>user null, token null, status idle<br/>cartSlice and wishlistSlice reset to initial state"]
    E5 --> E6["persistToken sees token change<br/>clearToken removes localStorage token"]
    E6 --> E7["Guards re-render as guest"]
```

**Files involved:** `src/main.jsx` (providers, interceptor setup), `src/store/index.js` (setupStore with auth, ui, category, cart, wishlist reducers, persistToken), `src/store/slices/authSlice.js` (initialAuthState, fetchMe and its reducers), `src/store/slices/cartSlice.js` (fetchCart, reset on fetchMe.rejected), `src/store/slices/wishlistSlice.js` (fetchWishlist, reset on fetchMe.rejected), `src/utils/storage.js` (loadToken, clearToken), `src/App.jsx` (dispatches fetchMe while checking, then fetchCart + fetchWishlist for a customer), `src/api/authApi.js` (me), `src/api/axios.js` (token and 401 interceptors), `src/api/sessionExpired.js` (logout + toast), `src/routes/guards.jsx` (spinner while checking).
