# Remove a cart line – /cart

The "Remove" button on a cart line deletes that whole line (any quantity) on the server, which answers with the whole recalculated cart. It works for every line, also inactive or sold-out ones.

```mermaid
flowchart TD
    A["User clicks Remove<br/>CartPage.jsx CartItem button"] --> B{"Button disabled?<br/>cart.updating"}
    B -->|Yes| X0["Click ignored"]
    B -->|No| C["run removeCartItem product._id<br/>useCartAction: dispatch .unwrap in try/catch"]
    C --> C1["removeCartItem.pending<br/>cart.updating = true"]
    C1 --> D["shopApi.js cartApi.remove productId<br/>api.delete /cart/items/productId"]
    D --> AX["api/axios.js request interceptor<br/>Authorization Bearer token"]
    AX --> API["DELETE /api/cart/items/:productId<br/>Backend: see docs in backend repo"]
    API --> Q{"2xx response?"}
    Q -->|Yes| S1["response interceptor returns res.data<br/>callApi returns data = full recalculated cart"]
    S1 --> S2["removeCartItem.fulfilled to saveServerCart<br/>line gone, totals replaced, updating false"]
    S2 --> S3{"items left?"}
    S3 -->|Yes| S4["Rows, summary and Navbar badge re-render<br/>no toast"]
    S3 -->|No| S5["EmptyState Your cart is empty<br/>badge hidden because itemCount 0"]
    Q -->|No| ER["response interceptor<br/>toApiError status, message, errors"]
    ER --> U{"401 and token held?"}
    U -->|Yes| SE["onUnauthorized<br/>dispatch logout + toast.error session ended<br/>cart reset"]
    U -->|No| RJ["Promise.reject apiError"]
    SE --> RJ
    RJ --> R1["rejectWithValue err<br/>removeCartItem.rejected: updating false, cart unchanged"]
    R1 --> R2["unwrap throws<br/>catch: toast.error err.message, run returns false"]
```

**Files involved:** `src/pages/customer/CartPage.jsx` (CartItem Remove button, useCartAction, empty state), `src/store/slices/cartSlice.js` (removeCartItem, saveServerCart), `src/api/shopApi.js` (cartApi.remove), `src/api/axios.js` (interceptors), `src/api/sessionExpired.js` (401 handler), `src/components/layout/Navbar.jsx` (badge).
