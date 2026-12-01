# Toggle the wishlist heart – product card and /product/:slug

The heart on a `ProductCard` and on the product page saves the product when it is not saved yet and removes it when it is. The thunk reads the store to decide, calls the matching endpoint and replaces the wishlist with the server's answer. Guests are sent to login, admins get a toast.

```mermaid
flowchart TD
    A1["User clicks heart<br/>ProductCard.jsx, inWishlist = selectIsInWishlist product._id"] --> H1["handleWishlist<br/>ProductCard.jsx"]
    A2["User clicks heart Button<br/>ProductDetailPage.jsx, inWishlist = productIds.includes String id"] --> H2["handleWishlist<br/>ProductDetailPage.jsx"]
    H1 --> RC["requireCustomer<br/>hooks/useCustomerAction.js"]
    H2 --> RC
    RC --> RC1{"user logged in?"}
    RC1 -->|No| G1["navigate /login?redirect=current path + search<br/>return false"]
    RC1 -->|Yes| RC2{"user.role is customer?"}
    RC2 -->|No| G2["toast.error Admins cannot shop.<br/>Log in with a customer account. return false"]
    RC2 -->|Yes| T["dispatch toggleWishlist product._id<br/>wishlistSlice.js, .unwrap"]
    T --> T1["toggleWishlist.pending<br/>wishlist.updating = true"]
    T1 --> T2["saved = getState wishlist.productIds<br/>includes String productId"]
    T2 --> T3{"saved?"}
    T3 -->|No| AD["shopApi.js wishlistApi.add productId<br/>api.post /wishlist/productId, no body"]
    T3 -->|Yes| RM["shopApi.js wishlistApi.remove productId<br/>api.delete /wishlist/productId"]
    AD --> AX1["api/axios.js request interceptor<br/>Authorization Bearer token"]
    RM --> AX2["api/axios.js request interceptor<br/>Authorization Bearer token"]
    AX1 --> API1["POST /api/wishlist/:productId<br/>Backend: see docs in backend repo"]
    AX2 --> API2["DELETE /api/wishlist/:productId<br/>Backend: see docs in backend repo"]
    API1 --> Q{"2xx response?"}
    API2 --> Q
    Q -->|Yes| S1["response interceptor returns res.data<br/>thunk returns data + added = not saved"]
    S1 --> S2["toggleWishlist.fulfilled to saveServerList<br/>productIds mapped to String, items, updating false"]
    S2 --> S3{"res.added?"}
    S3 -->|Yes| S4["toast.success Saved to wishlist<br/>heart filled, aria-pressed true, badge +1"]
    S3 -->|No| S5["toast.success Removed from wishlist<br/>heart empty, aria-pressed false, badge -1"]
    Q -->|No| ER["response interceptor<br/>toApiError status, message, errors"]
    ER --> U{"401 and token held?"}
    U -->|Yes| SE["onUnauthorized<br/>dispatch logout + toast.error session ended<br/>cart and wishlist reset"]
    U -->|"No, e.g. 404 product not found"| RJ["Promise.reject apiError"]
    SE --> RJ
    RJ --> R1["rejectWithValue err<br/>toggleWishlist.rejected: updating false, list unchanged"]
    R1 --> R2["unwrap throws<br/>catch: toast.error err.message"]
```

**Files involved:** `src/components/product/ProductCard.jsx` (heart button, handleWishlist), `src/pages/public/ProductDetailPage.jsx` (heart Button, handleWishlist), `src/hooks/useCustomerAction.js` (guest/admin check), `src/store/slices/wishlistSlice.js` (toggleWishlist with getState, saveServerList, selectIsInWishlist, selectWishlist), `src/api/shopApi.js` (wishlistApi.add, wishlistApi.remove), `src/api/axios.js` (interceptors), `src/api/sessionExpired.js` (401 handler).
