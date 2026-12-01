# Apply coupon – /checkout (step 3 Review)

On the review step a logged-in customer types a coupon code and presses Apply or Enter. The client checks the format with Zod, then asks the server for a totals preview. Nothing is saved on the server.

```mermaid
flowchart TD
    U["Customer types code<br/>input onChange: setCouponInput toUpperCase"] --> SUB["Submit coupon form<br/>CheckoutPage.jsx applyCoupon"]
    SUB --> PD["event.preventDefault"]
    PD --> Z["couponCodeSchema.safeParse couponInput<br/>utils/validators.js: trim, min 1, toUpperCase, 3-20 A-Z0-9"]
    Z --> ZV{"Valid format?"}
    ZV -->|No| ZE["setCouponError first issue message<br/>Enter a coupon code, or must be 3-20 letters or digits"]
    ZE --> STOP["return, no request sent"]
    ZV -->|Yes| AP["setCouponError empty<br/>setApplying true, Apply button loading"]
    AP --> API["couponApi.validate parsed.data<br/>api/shopApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["POST /api/coupons/validate<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["setCouponPreview res.data<br/>code, type, value, itemsPrice, discountPrice, shippingPrice, totalPrice"]
    S2 --> S3["dispatch setCouponCode res.data.code<br/>checkoutSlice, persisted to sessionStorage"]
    S3 --> S4["toast.success res.message"]
    S4 --> S5["UI: CODE applied + Remove<br/>OrderTotals shows preview totals"]
    OK -->|No| E0{"401 and had token?"}
    E0 -->|Yes| E401["onUnauthorized<br/>createSessionExpiredHandler main.jsx"]
    E0 -->|No| E1["toApiError: status, message, errors"]
    E401 --> E1
    E1 --> E2["catch: setCouponPreview null<br/>dispatch setCouponCode empty"]
    E2 --> E3["setCouponError err.message<br/>shown under the box, aria-invalid"]
    S5 --> FIN["finally: setApplying false"]
    E3 --> FIN
```

**Files involved:** `src/pages/customer/CheckoutPage.jsx` (applyCoupon, coupon form), `src/utils/validators.js` (couponCodeSchema), `src/api/shopApi.js` (couponApi.validate), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/store/slices/checkoutSlice.js` (setCouponCode), `src/store/index.js` (persistCheckout), `src/components/order/OrderParts.jsx` (OrderTotals), `src/main.jsx` (createSessionExpiredHandler).
