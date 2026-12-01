# Order detail – /account/orders/:id

A logged-in customer opens one of their orders. The page shows items, the status timeline, totals, payment, shipping address and note, and shows "Pay now" or "Cancel order" only when the server would allow them. It is also Stripe's cancel_url target.

```mermaid
flowchart TD
    U1["Click an order card in OrdersPage"] --> PR["ProtectedRoute<br/>routes/guards.jsx"]
    U2["Stripe cancel_url, success page View order,<br/>or CheckoutPage fallback after a failed Stripe session"] --> PR
    PR --> LAY["AccountLayout<br/>layouts/AccountLayout.jsx"]
    LAY --> OD["OrderDetailPage<br/>pages/customer/OrderDetailPage.jsx<br/>id = useParams"]
    OD --> G1["useEffect: orderApi.get id<br/>api/shopApi.js"]
    G1 --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/orders/:id<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|No| E0{"401 and had token?"}
    E0 -->|Yes| SEH["onUnauthorized<br/>createSessionExpiredHandler main.jsx"]
    E0 -->|No| ER
    SEH --> ER["setError err.message<br/>404 also for other people's orders"]
    ER --> ERUI["Error text + Back to orders link"]
    OK -->|Yes| SO["setOrder res.data"]
    SO --> LD{"order loaded?"}
    LD -->|No| SP["FullPageSpinner"]
    LD -->|Yes| C1{"status in CUSTOMER_CANCELLABLE<br/>pending or confirmed?"}
    C1 -->|Yes| BC["Show Cancel order button<br/>see cancel-order.md"]
    C1 -->|No| C2
    BC --> C2{"CARD and paymentStatus pending<br/>and status pending?"}
    C2 -->|Yes| BP["Show Pay now button<br/>see pay-now.md"]
    C2 -->|No| RN
    BP --> RN["Render: orderNumber, formatDate createdAt, StatusBadge,<br/>OrderItems, OrderTimeline statusHistory, OrderTotals with coupon code,<br/>payment + StatusBadge paymentStatus, trackingNumber?, AddressBlock, note?"]
```

**Files involved:** `src/pages/customer/OrderDetailPage.jsx` (load, canCancel, canPay, layout), `src/api/shopApi.js` (orderApi.get), `src/api/axios.js` (token interceptor, 401 handling), `src/utils/constants.js` (CUSTOMER_CANCELLABLE, PAYMENT_METHODS), `src/utils/format.js` (formatDate, paymentLabel), `src/components/order/OrderParts.jsx` (AddressBlock, OrderItems, OrderTimeline, OrderTotals), `src/components/common/Badge.jsx` (StatusBadge), `src/routes/AppRoutes.jsx` (/account/orders/:id).
