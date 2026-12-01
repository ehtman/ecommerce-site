# Pay now – /account/orders/:id

For an unpaid card order that is still pending (for example the customer closed or left the Stripe page), the order detail page shows "Pay now". It asks the server for a new Stripe Checkout session and leaves the app for Stripe.

```mermaid
flowchart TD
    U["Customer clicks Pay now<br/>shown only if CARD, paymentStatus pending, status pending"] --> PN["payNow<br/>OrderDetailPage.jsx"]
    PN --> B1["setBusy true<br/>button loading"]
    B1 --> API["paymentApi.createCheckoutSession id<br/>api/shopApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["POST /api/payments/checkout-session<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| RP["redirectToPayment res.data.url<br/>utils/redirect.js"]
    RP --> V1{"new URL parses?"}
    V1 -->|No| BAD["return false"]
    V1 -->|Yes| V2{"protocol is https?"}
    V2 -->|No| BAD
    V2 -->|Yes| LOC["window.location.assign url<br/>browser leaves for Stripe, button stays busy"]
    LOC --> STRIPE["Stripe success_url /order-success/:id<br/>see order-success-polling.md"]
    BAD --> THR["throw Error Invalid payment link"]
    OK -->|No| E0{"401 and had token?"}
    E0 -->|Yes| SEH["onUnauthorized<br/>createSessionExpiredHandler main.jsx"]
    E0 -->|No| ERR
    SEH --> ERR["catch"]
    THR --> ERR
    ERR --> T1["toast.error err.message"]
    T1 --> T2["setBusy false"]
```

**Files involved:** `src/pages/customer/OrderDetailPage.jsx` (payNow, canPay), `src/api/shopApi.js` (paymentApi.createCheckoutSession), `src/api/axios.js` (token interceptor, 401 handling), `src/utils/redirect.js` (redirectToPayment), `src/utils/constants.js` (PAYMENT_METHODS).
