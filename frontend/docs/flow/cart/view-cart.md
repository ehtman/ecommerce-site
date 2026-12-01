# View the cart – /cart

Opening `/cart` (Navbar cart icon or a direct URL) always re-loads the cart from the server, because prices and stock may have changed since login. Only logged-in customers get past `ProtectedRoute`. Every number on the page is copied from the server's answer.

```mermaid
flowchart TD
    A["User opens /cart<br/>Navbar cart icon or URL"] --> B["AppRoutes.jsx<br/>Route /cart inside ProtectedRoute"]
    B --> C{"auth.status is checking?<br/>routes/guards.jsx ProtectedRoute"}
    C -->|Yes| SP["FullPageSpinner<br/>wait for fetchMe"]
    C -->|No| D{"user logged in?"}
    D -->|No| G1["Navigate /login?redirect=%2Fcart<br/>back here after login"]
    D -->|Yes| D2{"user.role is customer?"}
    D2 -->|No| G2["Navigate /admin"]
    D2 -->|Yes| E["CartPage.jsx<br/>cart = useSelector selectCart"]
    E --> F["useEffect: dispatch fetchCart<br/>cartSlice.js callApi cartApi.get"]
    F --> F1["fetchCart.pending<br/>status loading, error null"]
    F1 --> H["shopApi.js cartApi.get<br/>api.get /cart"]
    H --> AX["api/axios.js request interceptor<br/>Authorization Bearer token"]
    AX --> API["GET /api/cart<br/>Backend: see docs in backend repo"]
    API --> Q{"2xx response?"}
    Q -->|Yes| S1["response interceptor returns res.data<br/>callApi returns data = full cart"]
    S1 --> S2["fetchCart.fulfilled to saveServerCart<br/>items, totals, hasIssues, freeShippingMin, status idle"]
    Q -->|No| ER["response interceptor<br/>toApiError status, message, errors"]
    ER --> U{"401 and token held?"}
    U -->|Yes| SE["onUnauthorized<br/>dispatch logout + toast.error session ended<br/>cart reset, ProtectedRoute sends to /login"]
    U -->|No| RJ["Promise.reject apiError"]
    SE --> RJ
    RJ --> S3["fetchCart.rejected<br/>status idle, error = message or Could not load your cart"]

    S2 --> V{"What does CartPage render?"}
    S3 --> V
    V -->|"status loading and no items"| V1["FullPageSpinner"]
    V -->|"error and no items"| V2["EmptyState Could not load your cart<br/>Try again button dispatches fetchCart"]
    V -->|"no items"| V3["EmptyState Your cart is empty<br/>link Continue shopping to /shop"]
    V -->|"items"| V4["CartItem rows: image, name, price each, lineTotal,<br/>issue in red, QuantitySelector, Remove"]
    V4 --> V5["Order summary from server numbers<br/>subtotal, itemCount, shipping or Free, total"]
    V5 --> V6["Free-shipping bar<br/>remaining = freeShippingMin - subtotal, progress percent"]
    V6 --> V7{"hasIssues or itemCount 0 or updating?"}
    V7 -->|Yes| V8["Proceed to checkout disabled<br/>Fix the items marked in red before checkout"]
    V7 -->|No| V9["Proceed to checkout<br/>navigate /checkout, 404 until branch 15"]
```

**Files involved:** `src/routes/AppRoutes.jsx` (/cart route), `src/routes/guards.jsx` (ProtectedRoute), `src/pages/customer/CartPage.jsx` (fetch on open, empty/error/loaded states, summary), `src/store/slices/cartSlice.js` (fetchCart, saveServerCart, selectCart), `src/api/shopApi.js` (cartApi.get), `src/api/axios.js` (interceptors), `src/api/sessionExpired.js` (401 handler), `src/components/common/EmptyState.jsx`, `src/components/common/Spinner.jsx`.
