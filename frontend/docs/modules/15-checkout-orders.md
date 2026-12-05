# Module 15 – Checkout + orders

This branch turns a cart into an **order**: a 3-step checkout wizard (address → payment → review with coupon), cash on delivery or a Stripe card payment, a thank-you page that waits for Stripe's confirmation, and the customer's order history with cancel and "pay now".

Backend counterpart: the orders, coupons and payments modules of `shopease-learning` (and the full reference API `_refserver`).

## What you can do after this branch

- Check out in 3 steps, choosing a saved address (or adding one in a modal)
- Pay by **cash on delivery**, or by **card** on Stripe when `VITE_PAYMENT_CARD_ENABLED=true`
- Apply / remove a coupon (`WELCOME10`, `FLAT500` on the reference API) and see the server's preview totals
- Refresh in the middle of checkout without losing your progress
- See "My orders" with a status filter and pages, and each order's timeline
- Cancel an order while it is pending or confirmed; pay an unpaid card order later

## Pages

| Page          | File                                  | What it shows                                                                                         |
| ------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Checkout      | `pages/customer/CheckoutPage.jsx`     | Stepper; address cards + "Add new address"; payment radios; review, coupon, note, totals, place order |
| Order success | `pages/customer/OrderSuccessPage.jsx` | Thank you / confirming payment (polling) / not confirmed yet / payment failed                         |
| My orders     | `pages/customer/OrdersPage.jsx`       | Order cards, status filter, pagination, skeletons, empty state                                        |
| Order detail  | `pages/customer/OrderDetailPage.jsx`  | Items, timeline, totals, payment, address, note; Cancel (with reason), Pay now                        |

Shared pieces: `components/order/OrderParts.jsx` (`OrderTimeline`, `OrderItems`, `OrderTotals`, `AddressBlock`) and `StatusBadge` in `components/common/Badge.jsx`.

## Routes

| URL                               | Guard          | Layout                     | Page             |
| --------------------------------- | -------------- | -------------------------- | ---------------- |
| `/checkout`                       | ProtectedRoute | MainLayout                 | CheckoutPage     |
| `/order-success/:id`              | ProtectedRoute | MainLayout                 | OrderSuccessPage |
| `/account/orders?status=…&page=…` | ProtectedRoute | MainLayout → AccountLayout | OrdersPage       |
| `/account/orders/:id`             | ProtectedRoute | MainLayout → AccountLayout | OrderDetailPage  |

New navigation: an **Orders** tab in `AccountLayout` and **My orders** in the Navbar account menu and the mobile drawer.

## State shape (added)

```js
{
  checkout: {
    step: 1 | 2 | 3,
    addressId: null | string,
    paymentMethod: 'COD' | 'CARD',
    note: string,
    couponCode: string,      // only the code; the discount is always asked from the server
  },                         // mirrored in sessionStorage.checkout by persistCheckout()
}
```

| Action                                                                  | Effect                                     |
| ----------------------------------------------------------------------- | ------------------------------------------ |
| `setStep`, `setAddress`, `setPaymentMethod`, `setNote`, `setCouponCode` | replace one field                          |
| `resetCheckout`                                                         | back to the initial state (after an order) |
| `logout` (auth)                                                         | back to the initial state                  |

The slice uses a **lazy initial state** (`initialState: loadCheckout`), so every new store reads `sessionStorage`.

## Data flows

### Place a cash-on-delivery order

```mermaid
sequenceDiagram
  actor U as Customer
  participant CP as CheckoutPage
  participant S as Redux (checkout, cart)
  participant API as API
  U->>CP: opens /checkout
  CP->>API: GET /cart, GET /addresses
  API-->>CP: cart + addresses → default address pre-selected
  U->>CP: Continue → Review
  U->>CP: types WELCOME10, Apply
  CP->>API: POST /coupons/validate { code }
  API-->>CP: preview totals → "WELCOME10 applied", discount row
  U->>CP: Place order
  CP->>API: POST /orders { addressId, paymentMethod: 'COD', couponCode, note }
  alt 201
    API-->>CP: order
    CP->>S: resetCheckout(), fetchCart() → badge 0
    CP->>U: toast "Order placed!" → /order-success/:id (replace)
  else 403 unverified
    CP->>S: setUser({ …, isEmailVerified: false }) → notice + banner
  else 409 out of stock
    CP->>U: list of items + "Go to cart"
  end
```

### Card payment and the return from Stripe

```mermaid
sequenceDiagram
  actor U as Customer
  participant CP as CheckoutPage
  participant API as API
  participant ST as Stripe
  participant OS as OrderSuccessPage
  U->>CP: Card → Place order & pay
  CP->>API: POST /orders { paymentMethod: 'CARD', … }
  API-->>CP: order (pending, unpaid)
  CP->>API: POST /payments/checkout-session { orderId }
  API-->>CP: { url }
  CP->>ST: redirectToPayment(url) (https only) → window.location.assign
  ST-->>API: signed webhook → order paid
  ST->>OS: success_url /order-success/:id (full page load)
  loop every 3 s, max 10
    OS->>API: GET /orders/:id
  end
  OS->>U: "Thank you" when paymentStatus = 'paid'
```

If the session can't be created, the customer lands on `/account/orders/:id`, where **Pay now** retries.

### Cancel an order

```mermaid
sequenceDiagram
  actor U as Customer
  participant OD as OrderDetailPage
  participant API as API
  U->>OD: Cancel order
  OD->>U: dialog "Cancel this order?" + optional reason
  U->>OD: Cancel order (confirm)
  OD->>API: PATCH /orders/:id/cancel { reason }
  alt 200
    API-->>OD: updated order → badge "cancelled", new timeline entry
  else 400
    API-->>OD: "Orders that are … can no longer be cancelled" → toast
  end
```

## Files map (build order)

| Layer      | Files                                                                                                                                                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Uses       | `addressApi`, `AddressForm`, `Select/Textarea` (12); `formatPrice`, `thumb`, `Pagination` (13); `cartApi`, `cartSlice`, `CartPage` (14)                                                                                     |
| Utils      | `constants.js` (`ORDER_STATUSES`, `CUSTOMER_CANCELLABLE`, `PAYMENT_METHODS`, `MAX_ADDRESSES`, limits, poll timing), `validators.js` (`couponCodeSchema`), `format.js` (`paymentLabel`), `redirect.js` (`redirectToPayment`) |
| API        | `api/shopApi.js` → `orderApi`, `couponApi`, `paymentApi`                                                                                                                                                                    |
| Store      | `store/slices/checkoutSlice.js`, `store/index.js` (`persistCheckout`)                                                                                                                                                       |
| Components | `components/order/OrderParts.jsx`, `StatusBadge` in `components/common/Badge.jsx`                                                                                                                                           |
| Pages      | `CheckoutPage`, `OrderSuccessPage`, `OrdersPage`, `OrderDetailPage`                                                                                                                                                         |
| Routing    | `routes/AppRoutes.jsx`, `layouts/AccountLayout.jsx` (Orders tab), `components/layout/Navbar.jsx` (My orders)                                                                                                                |
| Tests      | `tests/msw/fixtures/orders.js`, `tests/msw/handlers/orders.js`, `tests/unit/checkout.test.js`, `tests/components/order.test.jsx`, `tests/pages/CheckoutPage*.test.jsx`, `tests/pages/OrderPages.test.jsx`                   |

## Tests

| File                                     | Covers                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/unit/checkout.test.js`            | slice reducers, lazy sessionStorage load, broken JSON, logout reset, `persistCheckout` (incl. blocked storage), `couponCodeSchema`, `paymentLabel`, `formatPrice`, `redirectToPayment`                                                                                                                                                                                                                           |
| `tests/components/order.test.jsx`        | timeline order/current/cancelled/"by store", items, totals (discount, free shipping), address, StatusBadge colours                                                                                                                                                                                                                                                                                               |
| `tests/pages/CheckoutPage.test.jsx`      | stepper + default address, address required, add address modal, 5-address limit, empty cart → /cart, back/forward/Change, sessionStorage save + restore, stale address → step 1, coupon format (no request), success/remove, 404/400 reasons, re-check after refresh, COD order body (no prices) → success + cart cleared, 409 list, 403 notice + banner, unverified resend (+429), cart issues, guest redirect  |
| `tests/pages/CheckoutPage.card.test.jsx` | card enabled (mocked constant), redirect to the Stripe URL (stubbed `window.location.assign`), non-https URL refused, session failure → order page with Pay now                                                                                                                                                                                                                                                  |
| `tests/pages/OrderPages.test.jsx`        | success page (COD, polling to paid with fake timers, give up + timer cleared, failed, 404); orders list (10 per page, page 2 in URL, status filter → `?status=` and page 1, filter kept on paging, bad URL values, empty + error); detail (timeline, no actions when shipped, cancel dialog keep/confirm with reason, cancel refused, Pay now success/error/bad URL, 404); Navbar + drawer links; guest redirect |

Run: `npm test` · coverage: `npm run test:coverage` (gate 85% lines; this branch ~96%).

## Try it (manual)

1. `.env`: `VITE_API_URL=http://localhost:5001/api` (reference API), `npm run dev`, register + verify a customer.
2. Add products to the cart, open `/checkout`. Add a new address in the modal; it gets selected.
3. Continue → Review. Apply `welcome10` (lower case works), then `NOPE`. Watch the Network tab: `POST /orders` contains **no prices**.
4. Refresh on the review step → still there (DevTools → Application → Session Storage → `checkout`).
5. Place a COD order → thank-you page; the cart is empty.
6. `/account/orders`: filter "pending", go to page 2, copy the URL into a new tab.
7. Open the order, Cancel with a reason → the timeline gets a "cancelled" entry.
8. With Stripe test keys on the server and `VITE_PAYMENT_CARD_ENABLED=true`: pay with `4242 4242 4242 4242`, watch "Confirming your payment…" turn into "Thank you".

## Exercises

1. Show "Free shipping!" on the review step when `shippingPrice` is 0, and a hint "Add Rs X more for free shipping" otherwise. Where does X come from (client or server)?
2. Make the stepper's finished steps clickable (jump back to step 1 from the ✓). Which steps must stay unreachable?
3. Add a "Reorder" button on delivered orders that puts the same items back into the cart. Which API calls does it need?
4. The success page polls with `setInterval`. Rewrite it with `setTimeout` + "exponential backoff" (3 s, 6 s, 12 s…). Update the fake-timer test first.
5. Put the orders page size (`?limit=`) in the URL. What should happen to `page` when the limit changes?
