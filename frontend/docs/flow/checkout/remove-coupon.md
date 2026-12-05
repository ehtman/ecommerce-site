# Remove coupon – /checkout (step 3 Review)

When a coupon preview is shown, the customer can press Remove. This happens only in the browser: no request is sent, and the totals go back to the cart's own server totals.

```mermaid
flowchart TD
    U["Customer clicks Remove<br/>next to CODE applied"] --> RC["removeCoupon<br/>CheckoutPage.jsx"]
    RC --> L1["setCouponPreview null"]
    L1 --> L2["setCouponInput empty<br/>setCouponError empty"]
    L2 --> L3["dispatch setCouponCode empty<br/>checkoutSlice.js"]
    L3 --> PS["persistCheckout store/index.js<br/>sessionStorage.setItem checkout"]
    PS --> T["totals = cart.subtotal, discountPrice 0,<br/>cart.shipping, cart.total"]
    T --> UI["Coupon form shown again<br/>OrderTotals without coupon"]
```

**Files involved:** `src/pages/customer/CheckoutPage.jsx` (removeCoupon, totals fallback), `src/store/slices/checkoutSlice.js` (setCouponCode), `src/store/index.js` (persistCheckout), `src/components/order/OrderParts.jsx` (OrderTotals).
