# Move a wishlist product to the cart – /account/wishlist

"Move to cart" makes two server calls in a row: it first adds one unit to the cart, and only if that worked removes the product from the wishlist. If the cart refuses (for example already 10 in the cart), the product stays saved.

```mermaid
flowchart TD
    A["User clicks Move to cart<br/>WishlistPage.jsx Button"] --> B{"Button disabled?<br/>out of stock, or busy = wishlist.updating or cart.updating"}
    B -->|Yes| X0["Click ignored"]
    B -->|No| C["moveToCart product<br/>WishlistPage.jsx try block"]
    C --> D["dispatch addToCart productId, quantity 1<br/>cartSlice.js, .unwrap"]
    D --> D1["addToCart.pending<br/>cart.updating = true, busy"]
    D1 --> D2["shopApi.js cartApi.add<br/>api.post /cart/items body productId, quantity 1"]
    D2 --> AX1["api/axios.js request interceptor<br/>Authorization Bearer token"]
    AX1 --> API1["POST /api/cart/items<br/>Backend: see docs in backend repo"]
    API1 --> Q1{"2xx response?"}
    Q1 -->|Yes| S1["addToCart.fulfilled to saveServerCart<br/>cart replaced, updating false, cart badge updates"]
    Q1 -->|No| ER1["response interceptor<br/>toApiError, 401 with token calls onUnauthorized"]
    ER1 --> R1["addToCart.rejected: updating false<br/>unwrap throws, toggleWishlist never runs"]

    S1 --> E["dispatch toggleWishlist product._id<br/>wishlistSlice.js, .unwrap"]
    E --> E1["toggleWishlist.pending<br/>wishlist.updating = true"]
    E1 --> E2{"saved = productIds includes String id?"}
    E2 -->|"Yes, normal case"| E3["shopApi.js wishlistApi.remove<br/>api.delete /wishlist/productId"]
    E2 -->|No| E4["shopApi.js wishlistApi.add<br/>api.post /wishlist/productId"]
    E3 --> AX2["api/axios.js request interceptor<br/>Authorization Bearer token"]
    E4 --> AX3["api/axios.js request interceptor<br/>Authorization Bearer token"]
    AX2 --> API2["DELETE /api/wishlist/:productId<br/>Backend: see docs in backend repo"]
    AX3 --> API3["POST /api/wishlist/:productId<br/>Backend: see docs in backend repo"]
    API2 --> Q2{"2xx response?"}
    API3 --> Q2
    Q2 -->|Yes| S2["toggleWishlist.fulfilled to saveServerList<br/>card removed, updating false, wishlist badge updates"]
    S2 --> S3["toast.success Moved to cart"]
    Q2 -->|No| ER2["response interceptor<br/>toApiError, 401 with token calls onUnauthorized"]
    ER2 --> R2["toggleWishlist.rejected: updating false<br/>item is in cart AND still in wishlist"]

    ER1 --> SE["onUnauthorized when 401 and token held<br/>dispatch logout + toast.error session ended<br/>cart and wishlist reset"]
    ER2 --> SE
    R1 --> CT["catch err<br/>toast.error err.message"]
    R2 --> CT
```

**Files involved:** `src/pages/customer/WishlistPage.jsx` (moveToCart, busy flag), `src/store/slices/cartSlice.js` (addToCart, saveServerCart, selectCartUpdating), `src/store/slices/wishlistSlice.js` (toggleWishlist, saveServerList), `src/api/shopApi.js` (cartApi.add, wishlistApi.remove, wishlistApi.add), `src/api/axios.js` (interceptors), `src/api/sessionExpired.js` (401 handler), `src/components/layout/Navbar.jsx` (badges).
