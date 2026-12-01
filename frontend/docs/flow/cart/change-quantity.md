# Change a cart line's quantity – /cart

On the cart page each line has a "− n +" `QuantitySelector`. A click SETS the line to the new quantity on the server, which answers with the whole recalculated cart. Inactive or sold-out lines show no selector and can only be removed.

```mermaid
flowchart TD
    A["CartPage.jsx CartItem<br/>max = Math.max 1, Math.min MAX_CART_QTY, product.stock"] --> B{"canChange?<br/>product.isActive and product.stock over 0"}
    B -->|No| X0["No selector shown<br/>line can only be removed"]
    B -->|Yes| C["QuantitySelector value quantity, max, disabled = cart.updating<br/>limitHint: Limit 10 per product or Only n in stock"]
    C --> D["User clicks minus or plus"]
    D --> E{"Button disabled?<br/>updating, or value at min 1, or value at max"}
    E -->|Yes| X1["Click ignored"]
    E -->|No| F["onChange q<br/>run updateCartItem productId, quantity q"]
    F --> G["useCartAction run<br/>dispatch thunk .unwrap in try/catch"]
    G --> G1["updateCartItem.pending<br/>cart.updating = true, all cart buttons disable"]
    G1 --> H["shopApi.js cartApi.update productId, quantity<br/>api.put /cart/items/productId body quantity"]
    H --> AX["api/axios.js request interceptor<br/>Authorization Bearer token"]
    AX --> API["PUT /api/cart/items/:productId<br/>Backend: see docs in backend repo"]
    API --> Q{"2xx response?"}
    Q -->|Yes| S1["response interceptor returns res.data<br/>callApi returns data = full recalculated cart"]
    S1 --> S2["updateCartItem.fulfilled to saveServerCart<br/>new lineTotal, subtotal, shipping, total, updating false"]
    S2 --> S3["run returns true<br/>row, summary and Navbar badge re-render, no toast"]
    Q -->|No| ER["response interceptor<br/>toApiError status, message, errors"]
    ER --> U{"401 and token held?"}
    U -->|Yes| SE["onUnauthorized<br/>dispatch logout + toast.error session ended<br/>cart reset"]
    U -->|"No, e.g. 400 only n left in stock"| RJ["Promise.reject apiError"]
    SE --> RJ
    RJ --> R1["rejectWithValue err<br/>updateCartItem.rejected: updating false, cart unchanged"]
    R1 --> R2["unwrap throws<br/>catch: toast.error err.message, run returns false"]
```

**Files involved:** `src/pages/customer/CartPage.jsx` (CartItem, useCartAction, limitHint), `src/components/common/QuantitySelector.jsx` (min/max stepper), `src/store/slices/cartSlice.js` (updateCartItem, updating flag, saveServerCart), `src/api/shopApi.js` (cartApi.update), `src/api/axios.js` (interceptors), `src/api/sessionExpired.js` (401 handler), `src/utils/constants.js` (MAX_CART_QTY).
