# Clear the cart – /cart

"Clear cart" opens a confirm dialog. Confirming empties the whole cart on the server, which answers with the (now empty) cart; the page then shows the empty state.

```mermaid
flowchart TD
    A["User clicks Clear cart<br/>CartPage.jsx, disabled while cart.updating"] --> B["setConfirmClear true<br/>ConfirmDialog opens: Clear cart?"]
    B --> C{"User choice"}
    C -->|"Back, Escape, backdrop or close"| X0["onClose: setConfirmClear false<br/>nothing sent"]
    C -->|"Clear cart"| D["onConfirm<br/>await run clearCart"]
    D --> D1["clearCart.pending<br/>cart.updating = true, dialog button loading"]
    D1 --> E["shopApi.js cartApi.clear<br/>api.delete /cart"]
    E --> AX["api/axios.js request interceptor<br/>Authorization Bearer token"]
    AX --> API["DELETE /api/cart<br/>Backend: see docs in backend repo"]
    API --> Q{"2xx response?"}
    Q -->|Yes| S1["response interceptor returns res.data<br/>callApi returns data = empty cart"]
    S1 --> S2["clearCart.fulfilled to saveServerCart<br/>items empty, totals from server, updating false"]
    S2 --> S3["run returns true<br/>setConfirmClear false"]
    S3 --> S4["EmptyState Your cart is empty<br/>Navbar cart badge hidden"]
    Q -->|No| ER["response interceptor<br/>toApiError status, message, errors"]
    ER --> U{"401 and token held?"}
    U -->|Yes| SE["onUnauthorized<br/>dispatch logout + toast.error session ended<br/>cart reset"]
    U -->|No| RJ["Promise.reject apiError"]
    SE --> RJ
    RJ --> R1["rejectWithValue err<br/>clearCart.rejected: updating false, cart unchanged"]
    R1 --> R2["unwrap throws<br/>toast.error err.message, run returns false"]
    R2 --> R3["setConfirmClear false<br/>dialog closes, items still shown"]
```

**Files involved:** `src/pages/customer/CartPage.jsx` (Clear cart button, confirmClear state, ConfirmDialog onConfirm, useCartAction), `src/components/common/Modal.jsx` (ConfirmDialog), `src/store/slices/cartSlice.js` (clearCart, saveServerCart), `src/api/shopApi.js` (cartApi.clear), `src/api/axios.js` (interceptors), `src/api/sessionExpired.js` (401 handler).
