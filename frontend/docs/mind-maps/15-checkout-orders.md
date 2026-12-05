# Mind map – 15 Checkout + orders

Following [00 – How to think (frontend)](00-how-to-think-frontend.md).

```mermaid
mindmap
  root((15 Checkout + orders))
    Journeys
      Cart → checkout → COD → thank you
      Cart → checkout → card → Stripe → back → paid
      Apply / remove a coupon
      My orders → filter → page 2 → detail
      Cancel a pending order
      Pay now for an unpaid card order
    API
      /orders POST my :id cancel
      /coupons/validate
      /payments/checkout-session
      /addresses /cart (from 12, 14)
    Routes
      /checkout
      /order-success/:id
      /account/orders ?status ?page
      /account/orders/:id
    State
      checkout slice: step address payment note coupon
      sessionStorage copy
      page state: preview, problems, loading
      URL: status, page
    Rules
      send choices, never prices
      https-only redirect to Stripe
      paid only from the server
      verified email to order
    Tests
      wizard + coupon + 403 + 409
      card redirect with stubbed location
      polling with fake timers
      list filters, cancel, timeline
```

## 1. Users and journeys

| Actor                 | Can                                                               | Must never                                      |
| --------------------- | ----------------------------------------------------------------- | ----------------------------------------------- |
| Customer (verified)   | check out with COD or card, apply a coupon, see/cancel own orders | change prices, see other customers' orders      |
| Customer (unverified) | go through the wizard, resend the verification email              | place an order (server 403)                     |
| Guest                 | –                                                                 | open checkout or orders (→ `/login?redirect=…`) |
| Admin                 | –                                                                 | use customer checkout (guard → `/admin`)        |

Key journey: _cart → address → payment → review (coupon) → place order → thank-you page; the cart badge drops to 0._

## 2. API contract

| Method + path                     | Body                                          | `data` on success                                                             | Typical errors                                                               |
| --------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| POST `/orders`                    | addressId, paymentMethod?, couponCode?, note? | the order (201)                                                               | 400 empty cart/coupon, 403 unverified, 404 address, 409 `[{ name, reason }]` |
| GET `/orders/my?page&status`      | –                                             | orders + `meta { page, limit, total, pages }`                                 | 401                                                                          |
| GET `/orders/:id`                 | –                                             | order with `statusHistory[].changedBy { name, role }`                         | 404 (also for other people's orders)                                         |
| PATCH `/orders/:id/cancel`        | reason?                                       | the updated order                                                             | 400 not cancellable                                                          |
| POST `/coupons/validate`          | code                                          | `{ code, type, value, itemsPrice, discountPrice, shippingPrice, totalPrice }` | 400 reason, 404 not found                                                    |
| POST `/payments/checkout-session` | orderId                                       | `{ url }`                                                                     | 400 not payable / not configured, 403, 404                                   |

## 3. Rules the UI must respect

- R1: Send **choices** (address id, method, coupon code, note), never amounts.
- R2: Card payment only when `VITE_PAYMENT_CARD_ENABLED === 'true'` (must match the server).
- R3: Leave the app only to an `https://` URL received from our API.
- R4: An order is "paid" only when the server says so (Stripe webhook) → poll after returning.
- R5: Customers may cancel only `pending` / `confirmed` orders; "Pay now" only for unpaid, pending card orders.
- R6: Unverified customers can't order → explain + offer "Resend".
- R7: Coupon code format 3–20 letters/digits, checked before calling the server.

## 4. State decisions

| Data                                         | Where                             | Why                                            |
| -------------------------------------------- | --------------------------------- | ---------------------------------------------- |
| step, addressId, paymentMethod, note, coupon | Redux `checkout` + sessionStorage | survives modals, navigation and refresh        |
| cart                                         | Redux `cart` (branch 14)          | Navbar badge + cart + checkout                 |
| addresses, coupon preview, 409 problems      | `useState` in CheckoutPage        | only this page, always fresh from the server   |
| orders list filter + page                    | URL `?status=&page=`              | shareable, Back button works, survives refresh |
| one order, cancel dialog, reason             | `useState` in OrderDetailPage     | only this page                                 |

## 5. Error cases → what the user sees

| Case                             | UI                                                        |
| -------------------------------- | --------------------------------------------------------- |
| no address                       | "Add a shipping address to continue." + Continue disabled |
| bad coupon format                | message under the box, no request                         |
| coupon unknown/expired (404/400) | server reason under the box                               |
| 403 unverified                   | toast + verify notice + yellow banner, button disabled    |
| 409 out of stock                 | list "Name: reason" + "Go to cart"                        |
| Stripe session fails             | toast + order page with "Pay now"                         |
| webhook slow                     | "Confirming your payment…" → "Payment not confirmed yet"  |
| cancel refused (400)             | toast, dialog stays open                                  |
| order not found (404)            | message + link back                                       |

## 6. Tests (what proves it)

See [the module guide](../modules/15-checkout-orders.md#tests). 85 new tests (235 in total), ~96% line coverage.
