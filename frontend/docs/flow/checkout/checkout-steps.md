# Checkout wizard steps – /checkout

A logged-in customer with items in the cart opens `/checkout` (behind `ProtectedRoute`) and moves through three steps: Address, Payment, Review. The choices are kept in the Redux `checkoutSlice` and mirrored to `sessionStorage`, so a refresh keeps the progress.

```mermaid
flowchart TD
    U["Customer clicks Proceed to checkout<br/>CartPage.jsx navigate /checkout"] --> PR["ProtectedRoute<br/>routes/guards.jsx"]
    PR --> CP["CheckoutPage<br/>pages/customer/CheckoutPage.jsx"]
    CP --> INIT["checkoutSlice initialState = loadCheckout<br/>reads sessionStorage key checkout"]
    CP --> FC["dispatch fetchCart<br/>store/slices/cartSlice.js"]
    CP --> AL["addressApi.list<br/>api/shopApi.js"]
    CP --> SC{"savedCoupon in Redux?"}
    SC -->|Yes| CV["couponApi.validate savedCoupon<br/>POST /api/coupons/validate"]
    CV -->|ok| CVP["setCouponPreview res.data"]
    CV -->|error| CVE["dispatch setCouponCode empty<br/>setCouponInput empty"]
    FC --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AL --> AX
    CV --> AX
    AX --> BE["Backend: see docs in backend repo<br/>GET /api/cart, GET /api/addresses"]
    BE -->|"401 with token"| E401["response interceptor<br/>onUnauthorized = createSessionExpiredHandler main.jsx"]
    BE -->|"addresses error"| ALE["setAddresses empty list<br/>toast.error err.message"]
    BE -->|ok| LD["setAddresses res.data<br/>cart slice saveServerCart"]
    LD --> PRE{"chosen addressId still in list?"}
    PRE -->|No| PRE2["dispatch setAddress default or first<br/>if an old addressId existed: setStep 1"]
    PRE -->|Yes| R0{"redirecting?"}
    PRE2 --> R0
    ALE --> R0
    R0 -->|Yes| RS["Spinner: Taking you to secure payment"]
    R0 -->|No| R1{"addresses null, or cart loading with 0 items?"}
    R1 -->|Yes| FPS["FullPageSpinner"]
    R1 -->|No| R2{"cart empty and not placing?"}
    R2 -->|Yes| NC["Navigate replace /cart"]
    R2 -->|No| GD{"selected address exists?"}
    GD -->|No| S1["step = 1<br/>derived guard"]
    GD -->|Yes| SS["step = checkout.step"]
    S1 --> STEP{"Which step?"}
    SS --> STEP
    STEP -->|1| A1["Step 1 Address<br/>radio cards, onChange dispatch setAddress"]
    A1 --> A2{"Add new address clicked?<br/>tile shown only below MAX_ADDRESSES"}
    A2 -->|Yes| A3["Modal + AddressForm<br/>addressApi.create"]
    A3 --> A4["onSaved: append address, reload addressApi.list,<br/>dispatch setAddress saved._id"]
    A2 -->|No| A5{"address chosen?"}
    A5 -->|No| A6["Continue disabled<br/>Add a shipping address to continue"]
    A5 -->|Yes| A7["Continue to payment<br/>dispatch setStep 2"]
    STEP -->|2| P1["Step 2 Payment<br/>PAYMENT_OPTIONS COD and CARD"]
    P1 --> P2{"CARD_ENABLED?"}
    P2 -->|No| P3["CARD radio disabled<br/>paymentMethod forced to COD"]
    P2 -->|Yes| P4["onChange dispatch setPaymentMethod"]
    P3 --> P5["Back = setStep 1<br/>Review order = setStep 3"]
    P4 --> P5
    STEP -->|3| V1["Step 3 Review<br/>items, Ship to, Payment, note via setNote"]
    V1 --> V2["Coupon box + OrderTotals<br/>couponPreview or cart totals"]
    V2 --> V3{"user.isEmailVerified?"}
    V3 -->|No| V4["VerifyEmailNotice<br/>authApi.resendVerification, Place order disabled"]
    V3 -->|Yes| V5{"cart.hasIssues?"}
    V5 -->|Yes| V6["Place order disabled"]
    V5 -->|No| V7["Place order enabled<br/>Change links = setStep 1 or 2"]
    A7 --> PS["persistCheckout store/index.js<br/>sessionStorage.setItem checkout JSON"]
    P5 --> PS
    V7 --> PS
```

**Files involved:** `src/pages/customer/CheckoutPage.jsx` (wizard, guards, CheckoutSteps, VerifyEmailNotice), `src/store/slices/checkoutSlice.js` (step, addressId, paymentMethod, note, couponCode, loadCheckout), `src/store/index.js` (persistCheckout to sessionStorage), `src/store/slices/cartSlice.js` (fetchCart), `src/api/shopApi.js` (addressApi, couponApi), `src/api/authApi.js` (resendVerification), `src/api/axios.js` (interceptors), `src/components/checkout/AddressForm.jsx` (new address in modal), `src/components/order/OrderParts.jsx` (AddressBlock, OrderTotals), `src/utils/constants.js` (CARD_ENABLED, MAX_ADDRESSES, PAYMENT_METHODS, ORDER_NOTE_MAX), `src/routes/AppRoutes.jsx` (/checkout route), `src/routes/guards.jsx` (ProtectedRoute).
