# View the wishlist – /account/wishlist

The "Wishlist" tab of the account area (or the Navbar heart icon) shows the saved products with today's prices. The page re-loads the wishlist every time it opens, because a saved product may have been deactivated or sold out since.

```mermaid
flowchart TD
    A["User opens /account/wishlist<br/>Navbar heart icon or AccountLayout Wishlist tab"] --> B["AppRoutes.jsx<br/>ProtectedRoute, AccountLayout, Route wishlist"]
    B --> C{"auth.status is checking?<br/>routes/guards.jsx ProtectedRoute"}
    C -->|Yes| SP["FullPageSpinner<br/>wait for fetchMe"]
    C -->|No| D{"user logged in?"}
    D -->|No| G1["Navigate /login?redirect=%2Faccount%2Fwishlist"]
    D -->|Yes| D2{"user.role is customer?"}
    D2 -->|No| G2["Navigate /admin"]
    D2 -->|Yes| E["WishlistPage.jsx<br/>items, status, updating = useSelector selectWishlist"]
    E --> F["useEffect: dispatch fetchWishlist<br/>wishlistSlice.js"]
    F --> F1["fetchWishlist.pending<br/>status loading"]
    F1 --> H["shopApi.js wishlistApi.get<br/>api.get /wishlist"]
    H --> AX["api/axios.js request interceptor<br/>Authorization Bearer token"]
    AX --> API["GET /api/wishlist<br/>Backend: see docs in backend repo"]
    API --> Q{"2xx response?"}
    Q -->|Yes| S1["response interceptor returns res.data<br/>thunk returns data = productIds + items"]
    S1 --> S2["fetchWishlist.fulfilled to saveServerList<br/>productIds mapped to String, items, status idle"]
    Q -->|No| ER["response interceptor<br/>toApiError status, message, errors"]
    ER --> U{"401 and token held?"}
    U -->|Yes| SE["onUnauthorized<br/>dispatch logout + toast.error session ended<br/>wishlist reset, ProtectedRoute sends to /login"]
    U -->|No| RJ["Promise.reject apiError"]
    SE --> RJ
    RJ --> S3["fetchWishlist.rejected<br/>status idle, no error message stored"]
    S2 --> V{"What does WishlistPage render?"}
    S3 --> V
    V -->|"status loading and no items"| V1["FullPageSpinner"]
    V -->|"no items"| V2["EmptyState Your wishlist is empty<br/>link Browse products to /shop"]
    V -->|"items"| V3["Wishlist count heading + grid of cards<br/>image, name, PriceTag"]
    V3 --> V4["Per card: Move to cart, disabled if out of stock or busy<br/>Remove, disabled if busy<br/>busy = wishlist.updating or cart.updating"]
```

**Files involved:** `src/routes/AppRoutes.jsx` (account/wishlist route), `src/routes/guards.jsx` (ProtectedRoute), `src/layouts/AccountLayout.jsx` (Wishlist tab), `src/pages/customer/WishlistPage.jsx` (fetch on open, states, buttons), `src/store/slices/wishlistSlice.js` (fetchWishlist, saveServerList, selectWishlist), `src/store/slices/cartSlice.js` (selectCartUpdating), `src/api/shopApi.js` (wishlistApi.get), `src/api/axios.js` (interceptors), `src/api/sessionExpired.js` (401 handler).
