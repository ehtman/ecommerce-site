# Place card order and redirect to Stripe – /checkout (step 3 Review)

With Card selected (only possible when `CARD_ENABLED`), "Place order & pay" first creates the order, then asks the server for a Stripe Checkout session and leaves the app for Stripe's page. If that fails, the unpaid order already exists and the customer is sent to its detail page.

```mermaid
flowchart TD
    U["Customer clicks Place order and pay<br/>paymentMethod CARD"] --> PO["placeOrder<br/>CheckoutPage.jsx"]
    PO --> ST["setPlacing true<br/>setProblems empty"]
    ST --> API["orderApi.place<br/>addressId, paymentMethod CARD, couponCode?, note?"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["POST /api/orders<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success 201?"}
    OK -->|No| PE["Same error branches as COD<br/>403 setUser unverified, 409 setProblems, toast.error, setPlacing false"]
    OK -->|Yes| S1["dispatch resetCheckout<br/>dispatch fetchCart"]
    S1 --> PM{"order.paymentMethod is CARD?"}
    PM -->|No| COD["COD flow<br/>see place-cod-order.md"]
    PM -->|Yes| RD["setRedirecting true<br/>Spinner: Taking you to secure payment"]
    RD --> GS["goToStripe order._id"]
    GS --> CS["paymentApi.createCheckoutSession orderId<br/>api/shopApi.js"]
    CS --> AX2["axios instance api/axios.js"]
    AX2 --> BE2["POST /api/payments/checkout-session<br/>Backend: see docs in backend repo"]
    BE2 --> OK2{"Success?"}
    OK2 -->|Yes| RP["redirectToPayment session.data.url<br/>utils/redirect.js"]
    RP --> V1{"new URL parses?"}
    V1 -->|No| BAD["return false"]
    V1 -->|Yes| V2{"protocol is https?"}
    V2 -->|No| BAD
    V2 -->|Yes| LOC["window.location.assign url<br/>browser leaves the SPA for Stripe Checkout"]
    LOC --> STRIPE["Stripe success_url = /order-success/:id<br/>see order-success-polling.md"]
    BAD --> THR["throw Error Invalid payment link"]
    OK2 -->|No| E401{"401 and had token?"}
    E401 -->|Yes| SEH["onUnauthorized<br/>createSessionExpiredHandler main.jsx"]
    E401 -->|No| ERR
    SEH --> ERR
    THR --> ERR["catch in goToStripe"]
    ERR --> T1["toast.error message + You can pay from your order page."]
    T1 --> N1["navigate replace /account/orders/orderId<br/>OrderDetailPage with Pay now"]
```

**Files involved:** `src/pages/customer/CheckoutPage.jsx` (placeOrder, goToStripe, redirecting screen), `src/api/shopApi.js` (orderApi.place, paymentApi.createCheckoutSession), `src/api/axios.js` (token interceptor, 401 handling), `src/utils/redirect.js` (redirectToPayment), `src/store/slices/checkoutSlice.js` (resetCheckout), `src/store/slices/cartSlice.js` (fetchCart), `src/utils/constants.js` (CARD_ENABLED, PAYMENT_METHODS), `src/pages/customer/OrderDetailPage.jsx` (fallback page).
