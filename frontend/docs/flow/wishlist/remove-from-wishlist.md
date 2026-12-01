# Remove a product from the wishlist – /account/wishlist

The trash button on a wishlist card calls `toggleWishlist` for a product that is saved, so the thunk sends the DELETE request. The server answers the new list and the card disappears.

```mermaid
flowchart TD
    A["User clicks trash button<br/>WishlistPage.jsx, aria-label Remove name from wishlist"] --> B{"Button disabled?<br/>busy = wishlist.updating or cart.updating"}
    B -->|Yes| X0["Click ignored"]
    B -->|No| C["remove product<br/>WishlistPage.jsx"]
    C --> D["dispatch toggleWishlist product._id<br/>wishlistSlice.js, .unwrap"]
    D --> D1["toggleWishlist.pending<br/>wishlist.updating = true"]
    D1 --> D2["saved = getState wishlist.productIds<br/>includes String productId"]
    D2 --> D3{"saved?"}
    D3 -->|"Yes, the normal case on this page"| E["shopApi.js wishlistApi.remove productId<br/>api.delete /wishlist/productId"]
    D3 -->|"No, list out of date"| E2["shopApi.js wishlistApi.add productId<br/>api.post /wishlist/productId"]
    E --> AX["api/axios.js request interceptor<br/>Authorization Bearer token"]
    E2 --> AXB["api/axios.js request interceptor<br/>Authorization Bearer token"]
    AX --> API["DELETE /api/wishlist/:productId<br/>Backend: see docs in backend repo"]
    AXB --> API2["POST /api/wishlist/:productId<br/>Backend: see docs in backend repo"]
    API --> Q{"2xx response?"}
    API2 --> Q
    Q -->|Yes| S1["response interceptor returns res.data<br/>thunk returns data + added"]
    S1 --> S2["toggleWishlist.fulfilled to saveServerList<br/>productIds, items replaced, updating false"]
    S2 --> S3["toast.success Removed from wishlist<br/>card gone, Navbar wishlist badge updates"]
    S3 --> S4{"items left?"}
    S4 -->|No| S5["EmptyState Your wishlist is empty"]
    S4 -->|Yes| S6["Grid re-renders"]
    Q -->|No| ER["response interceptor<br/>toApiError status, message, errors"]
    ER --> U{"401 and token held?"}
    U -->|Yes| SE["onUnauthorized<br/>dispatch logout + toast.error session ended<br/>cart and wishlist reset"]
    U -->|No| RJ["Promise.reject apiError"]
    SE --> RJ
    RJ --> R1["rejectWithValue err<br/>toggleWishlist.rejected: updating false, list unchanged"]
    R1 --> R2["unwrap throws<br/>catch: toast.error err.message"]
```

**Files involved:** `src/pages/customer/WishlistPage.jsx` (remove, busy flag), `src/store/slices/wishlistSlice.js` (toggleWishlist, saveServerList), `src/store/slices/cartSlice.js` (selectCartUpdating), `src/api/shopApi.js` (wishlistApi.remove, wishlistApi.add), `src/api/axios.js` (interceptors), `src/api/sessionExpired.js` (401 handler), `src/components/layout/Navbar.jsx` (badge).
