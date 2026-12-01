# Add to cart from a product card – product grid (home, /shop, related products)

The "Add to cart" button on a `ProductCard` adds ONE unit of that product. Guests are sent to login and admins get a toast; only customers reach the API. The button is disabled when the product is out of stock or while another cart request is running.

```mermaid
flowchart TD
    A["User clicks Add to cart<br/>ProductCard.jsx button"] --> B{"Button disabled?<br/>outOfStock or cart.updating"}
    B -->|Yes| X0["Click ignored<br/>label shows Out of stock or a request is running"]
    B -->|No| C["handleAdd<br/>ProductCard.jsx"]
    C --> D["requireCustomer<br/>hooks/useCustomerAction.js"]
    D --> D1{"user logged in?"}
    D1 -->|No| G1["navigate /login?redirect=current path + search<br/>encodeURIComponent, return false"]
    D1 -->|Yes| D2{"user.role is customer?"}
    D2 -->|No| G2["toast.error Admins cannot shop.<br/>Log in with a customer account. return false"]
    D2 -->|Yes| E["dispatch addToCart productId, quantity 1<br/>cartSlice.js, .unwrap"]
    E --> E1["addToCart.pending<br/>cart.updating = true, buttons disable"]
    E1 --> F["shopApi.js cartApi.add productId, quantity<br/>api.post /cart/items body productId, quantity"]
    F --> AX["api/axios.js request interceptor<br/>Authorization Bearer token"]
    AX --> API["POST /api/cart/items<br/>Backend: see docs in backend repo"]
    API --> Q{"2xx response?"}
    Q -->|Yes| S1["response interceptor returns res.data<br/>callApi returns data = full recalculated cart"]
    S1 --> S2["addToCart.fulfilled to saveServerCart<br/>replace items and totals, updating false"]
    S2 --> S3["toast.success Added to cart<br/>Navbar cart badge shows new itemCount"]
    Q -->|No| ER["response interceptor<br/>toApiError status, message, errors"]
    ER --> U{"401 and token held?"}
    U -->|Yes| SE["onUnauthorized<br/>dispatch logout + toast.error session ended<br/>cart and wishlist slices reset"]
    U -->|"No, e.g. 400 over 10 or over stock"| RJ["Promise.reject apiError"]
    SE --> RJ
    RJ --> R1["rejectWithValue err<br/>addToCart.rejected: updating false, cart unchanged"]
    R1 --> R2["unwrap throws<br/>catch: toast.error err.message"]
```

**Files involved:** `src/components/product/ProductCard.jsx` (button, handleAdd), `src/hooks/useCustomerAction.js` (guest/admin check), `src/store/slices/cartSlice.js` (addToCart, updating flag, saveServerCart, selectCartUpdating), `src/api/shopApi.js` (cartApi.add), `src/api/axios.js` (interceptors), `src/api/sessionExpired.js` (401 handler), `src/components/layout/Navbar.jsx` (badge).
