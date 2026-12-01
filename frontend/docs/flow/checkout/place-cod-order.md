# Place cash-on-delivery order – /checkout (step 3 Review)

A logged-in, email-verified customer with a cart without issues clicks "Place order" with Cash on Delivery selected. Only choices are sent; the server reads the cart and calculates every price.

```mermaid
flowchart TD
    U["Customer clicks Place order<br/>enabled only if not cart.hasIssues and email verified"] --> PO["placeOrder<br/>CheckoutPage.jsx"]
    PO --> ST["setPlacing true<br/>setProblems empty"]
    ST --> API["orderApi.place<br/>addressId, paymentMethod COD, couponCode of couponPreview or undefined, note trimmed or undefined"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["POST /api/orders<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success 201?"}
    OK -->|Yes| S1["order = res.data"]
    S1 --> S2["dispatch resetCheckout<br/>checkoutSlice back to step 1"]
    S2 --> S3["dispatch fetchCart<br/>server emptied the cart, badge 0"]
    S3 --> PM{"order.paymentMethod is CARD?"}
    PM -->|Yes| CARD["Card flow<br/>see card-payment-redirect.md"]
    PM -->|No| S4["toast.success Order placed!"]
    S4 --> S5["navigate replace /order-success/order._id<br/>OrderSuccessPage"]
    OK -->|No| E0{"401 and had token?"}
    E0 -->|Yes| E401["onUnauthorized<br/>createSessionExpiredHandler main.jsx"]
    E0 -->|No| E1["toApiError: status, message, errors"]
    E401 --> E1
    E1 --> E2{"err.status 403?"}
    E2 -->|Yes| E3["dispatch setUser with isEmailVerified false<br/>VerifyEmailNotice + banner appear"]
    E2 -->|No| E4{"err.status 409?"}
    E3 --> E4
    E4 -->|Yes| E5["setProblems err.errors<br/>Some items need attention list + Go to cart link"]
    E4 -->|No| E6["toast.error err.message"]
    E5 --> E6
    E6 --> E7["setPlacing false"]
```

**Files involved:** `src/pages/customer/CheckoutPage.jsx` (placeOrder, problems list), `src/api/shopApi.js` (orderApi.place), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/store/slices/checkoutSlice.js` (resetCheckout), `src/store/slices/cartSlice.js` (fetchCart), `src/store/slices/authSlice.js` (setUser), `src/utils/constants.js` (PAYMENT_METHODS), `src/pages/customer/OrderSuccessPage.jsx` (destination), `src/main.jsx` (createSessionExpiredHandler).
