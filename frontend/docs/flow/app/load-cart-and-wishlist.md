# Load cart and wishlist after login – app (any URL)

As soon as the store knows a logged-in CUSTOMER (after login, register, Google login, or after `fetchMe` restores a saved session), `App.jsx` loads that customer's cart and wishlist once. Guests and admins load nothing, and logout resets both slices.

```mermaid
flowchart TD
    A["auth.user changes<br/>login, register, googleLogin fulfilled<br/>or fetchMe.fulfilled after reload"] --> B["App.jsx<br/>user = useSelector selectCurrentUser"]
    B --> C["customerId = user.role is ROLES.CUSTOMER ? user._id : null"]
    C --> D{"customerId changed?<br/>useEffect deps customerId, dispatch"}
    D -->|"No, e.g. profile edit keeps same _id"| N0["Nothing reloaded"]
    D -->|Yes| E{"customerId set?"}
    E -->|"No, guest or admin"| N1["return, nothing loaded<br/>server would answer 403 to admins"]
    E -->|Yes| F1["dispatch fetchCart<br/>cartSlice.js callApi cartApi.get"]
    E -->|Yes| G1["dispatch fetchWishlist<br/>wishlistSlice.js"]

    F1 --> F2["fetchCart.pending<br/>cart.status loading, error null"]
    F2 --> F3["shopApi.js cartApi.get<br/>api.get /cart"]
    G1 --> G2["fetchWishlist.pending<br/>wishlist.status loading"]
    G2 --> G3["shopApi.js wishlistApi.get<br/>api.get /wishlist"]

    F3 --> AX1["api/axios.js request interceptor<br/>Authorization Bearer token"]
    G3 --> AX2["api/axios.js request interceptor<br/>Authorization Bearer token"]
    AX1 --> API1["GET /api/cart<br/>Backend: see docs in backend repo"]
    AX2 --> API2["GET /api/wishlist<br/>Backend: see docs in backend repo"]

    API1 --> Q1{"2xx response?"}
    Q1 -->|Yes| F4["response interceptor returns res.data<br/>callApi returns data = full cart"]
    F4 --> F5["fetchCart.fulfilled to saveServerCart<br/>items, itemCount, subtotal, shipping, total, hasIssues,<br/>freeShippingMin if sent, status idle, error null, updating false"]
    Q1 -->|No| ER1["response interceptor<br/>toApiError status, message, errors"]
    ER1 --> U1{"401 and token held?"}
    U1 -->|Yes| SE["onUnauthorized<br/>api/sessionExpired.js<br/>dispatch logout + toast.error session ended"]
    U1 -->|No| RJ1["Promise.reject apiError"]
    SE --> RJ1
    RJ1 --> F6["rejectWithValue err<br/>fetchCart.rejected: status idle,<br/>error = message or Could not load your cart"]

    API2 --> Q2{"2xx response?"}
    Q2 -->|Yes| G4["response interceptor returns res.data<br/>thunk returns data = productIds + items"]
    G4 --> G5["fetchWishlist.fulfilled to saveServerList<br/>productIds mapped to String, items, status idle, updating false"]
    Q2 -->|No| ER2["response interceptor<br/>toApiError, same 401 check and onUnauthorized"]
    ER2 --> G6["rejectWithValue err<br/>fetchWishlist.rejected: status idle, no toast"]

    F5 --> R["Navbar badges, product hearts and CartPage<br/>re-render from the server's data"]
    G5 --> R
    SE --> LO["logout action<br/>cartSlice and wishlistSlice reset to initial state"]
```

**Files involved:** `src/App.jsx` (customerId effect dispatching fetchCart + fetchWishlist), `src/store/slices/authSlice.js` (sets auth.user, logout and fetchMe actions), `src/store/slices/cartSlice.js` (fetchCart, saveServerCart, reset on logout / fetchMe.rejected), `src/store/slices/wishlistSlice.js` (fetchWishlist, saveServerList, reset on logout / fetchMe.rejected), `src/api/shopApi.js` (cartApi.get, wishlistApi.get), `src/api/axios.js` (token and 401 interceptors), `src/api/sessionExpired.js` (logout + toast), `src/utils/constants.js` (ROLES).
