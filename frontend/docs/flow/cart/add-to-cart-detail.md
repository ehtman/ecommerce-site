# Add to cart from the product page – /product/:slug

On the product page the customer picks a quantity with the `QuantitySelector` (1 up to the smaller of 10 and the stock) and clicks "Add to cart". The chosen quantity is sent; the server adds it to any existing line and refuses if the total would pass 10 or the stock.

```mermaid
flowchart TD
    A["User sets quantity<br/>QuantitySelector onChange setQty<br/>max = Math.min MAX_CART_QTY, product.stock"] --> B["User clicks Add to cart<br/>ProductDetailPage.jsx ProductDetails Button"]
    B --> C{"Button disabled?<br/>outOfStock, or loading = cart.updating"}
    C -->|Yes| X0["Click ignored<br/>spinner while a cart request runs"]
    C -->|No| D["handleAdd<br/>ProductDetailPage.jsx"]
    D --> E["requireCustomer<br/>hooks/useCustomerAction.js"]
    E --> E1{"user logged in?"}
    E1 -->|No| G1["navigate /login?redirect=/product/slug<br/>comes back here after login, return false"]
    E1 -->|Yes| E2{"user.role is customer?"}
    E2 -->|No| G2["toast.error Admins cannot shop.<br/>Log in with a customer account. return false"]
    E2 -->|Yes| F["dispatch addToCart productId, quantity qty<br/>cartSlice.js, .unwrap"]
    F --> F1["addToCart.pending<br/>cart.updating = true, button shows spinner"]
    F1 --> H["shopApi.js cartApi.add productId, quantity<br/>api.post /cart/items body productId, quantity"]
    H --> AX["api/axios.js request interceptor<br/>Authorization Bearer token"]
    AX --> API["POST /api/cart/items<br/>Backend: see docs in backend repo"]
    API --> Q{"2xx response?"}
    Q -->|Yes| S1["response interceptor returns res.data<br/>callApi returns data = full recalculated cart"]
    S1 --> S2["addToCart.fulfilled to saveServerCart<br/>replace items and totals, updating false"]
    S2 --> S3["toast.success Added to cart<br/>Navbar cart badge updates"]
    Q -->|No| ER["response interceptor<br/>toApiError status, message, errors"]
    ER --> U{"401 and token held?"}
    U -->|Yes| SE["onUnauthorized<br/>dispatch logout + toast.error session ended<br/>cart and wishlist slices reset"]
    U -->|"No, e.g. 400 total over 10 or over stock"| RJ["Promise.reject apiError"]
    SE --> RJ
    RJ --> R1["rejectWithValue err<br/>addToCart.rejected: updating false, cart unchanged"]
    R1 --> R2["unwrap throws<br/>catch: toast.error err.message"]
```

**Files involved:** `src/pages/public/ProductDetailPage.jsx` (ProductDetails, qty state, handleAdd), `src/components/common/QuantitySelector.jsx` (1..max stepper), `src/components/common/Button.jsx` (loading disables), `src/hooks/useCustomerAction.js` (guest/admin check), `src/store/slices/cartSlice.js` (addToCart, saveServerCart), `src/api/shopApi.js` (cartApi.add), `src/api/axios.js` (interceptors), `src/api/sessionExpired.js` (401 handler), `src/utils/constants.js` (MAX_CART_QTY).
