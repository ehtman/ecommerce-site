# Order success page and payment polling – /order-success/:id

Shown after a COD order is placed, or when Stripe sends the browser back after a card payment (full page load). For a card order still waiting for Stripe's webhook, the page asks the server again every 3 s, up to 10 times. The browser never decides an order is paid.

```mermaid
flowchart TD
    U1["COD: CheckoutPage navigate replace"] --> PR["ProtectedRoute<br/>routes/guards.jsx"]
    U2["Card: Stripe success_url full page load<br/>App restores session first"] --> PR
    PR --> OSP["OrderSuccessPage<br/>pages/customer/OrderSuccessPage.jsx<br/>id = useParams"]
    OSP --> G1["useEffect: orderApi.get id<br/>api/shopApi.js"]
    G1 --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/orders/:id<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|No| E0{"401 and had token?"}
    E0 -->|Yes| SEH["onUnauthorized<br/>createSessionExpiredHandler main.jsx"]
    E0 -->|No| ER
    SEH --> ER["setError err.message<br/>e.g. 404 Order not found"]
    ER --> ERUI["Error text + Go to my orders link"]
    OK -->|Yes| SO["setOrder res.data"]
    SO --> W{"waitingForPayment?<br/>CARD and paymentStatus pending and not cancelled"}
    W -->|No| R0
    W -->|Yes| POLL["setInterval every PAYMENT_POLL_INTERVAL_MS 3000"]
    POLL --> TICK["tries + 1<br/>orderApi.get id"]
    TICK --> TOK{"Request ok?"}
    TOK -->|Yes| TS["setOrder res.data"]
    TOK -->|No| TI["ignored, try next tick"]
    TS --> MAX{"tries reached PAYMENT_POLL_MAX_TRIES 10?"}
    TI --> MAX
    MAX -->|Yes| GU["clearInterval<br/>setGaveUp true"]
    MAX -->|No| PAID{"still waitingForPayment?"}
    PAID -->|Yes| POLL
    PAID -->|No| CL["effect clean-up clearInterval"]
    CL --> R0
    GU --> R0{"paymentStatus failed?"}
    R0 -->|Yes| RF["XCircle: Payment failed<br/>card was not charged"]
    R0 -->|No| R1{"waiting and gaveUp?"}
    R1 -->|Yes| RG["Clock: Payment not confirmed yet"]
    R1 -->|No| R2{"waiting?"}
    R2 -->|Yes| RW["Spinner: Confirming your payment<br/>aria-live polite"]
    R2 -->|No| RT["CheckCircle2: Thank you for your order!"]
    RF --> DL["orderNumber, formatPrice totalPrice, paymentLabel<br/>View order and Continue shopping links"]
    RG --> DL
    RW --> DL
    RT --> DL
```

**Files involved:** `src/pages/customer/OrderSuccessPage.jsx` (load, polling effect, status texts), `src/api/shopApi.js` (orderApi.get), `src/api/axios.js` (token interceptor, 401 handling), `src/utils/constants.js` (PAYMENT_METHODS, PAYMENT_POLL_INTERVAL_MS, PAYMENT_POLL_MAX_TRIES), `src/utils/format.js` (formatPrice, paymentLabel), `src/routes/AppRoutes.jsx` (/order-success/:id), `src/routes/guards.jsx` (ProtectedRoute).
