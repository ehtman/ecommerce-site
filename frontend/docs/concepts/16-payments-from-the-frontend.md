# 16 – Payments from the frontend (redirects, and never trusting the client)

Taking money is the one place where a bug costs real money. The golden rule:

> **The browser only asks. The server decides.**
> Anything that runs in the browser can be read and changed by the user (DevTools, a proxy, a script).

## 1. Send choices, never prices

```js
// What CheckoutPage sends to POST /api/orders
{ addressId: 'a2', paymentMethod: 'CARD', couponCode: 'WELCOME10', note: 'Call first' }
```

No `price`, no `total`, no `discount`. The server reads the cart **from its own database**, checks stock (atomically), re-checks the coupon and calculates every number. If we sent a total, someone could change `4250` to `1` in DevTools.

The totals on the review step are a **preview** from the server (`POST /coupons/validate`), and the page says so: _"Final prices are confirmed by the server when you place the order."_

## 2. Card payments are a redirect to Stripe

We never touch card numbers. Stripe Checkout is a page **on Stripe's site**:

```mermaid
sequenceDiagram
  actor U as Customer
  participant C as CheckoutPage
  participant API as Our API
  participant S as Stripe Checkout
  participant W as Stripe webhook
  U->>C: Place order & pay
  C->>API: POST /orders { addressId, paymentMethod: 'CARD', … }
  API-->>C: 201 order (status pending, paymentStatus pending)
  C->>API: POST /payments/checkout-session { orderId }
  API->>S: create session (amount from the ORDER in the database)
  API-->>C: { url: 'https://checkout.stripe.com/…' }
  C->>U: window.location.assign(url)  (leaves our SPA)
  U->>S: types card details on Stripe
  S-->>W: signed webhook "checkout.session.completed"
  W->>API: mark order paid (only a SIGNED webhook can)
  S->>U: redirect to /order-success/:id (success_url)
  U->>API: GET /orders/:id every 3 s until paymentStatus = 'paid'
```

### Why `window.location.assign` and not `navigate()`?

`navigate()` only switches between **our** routes inside the SPA. Stripe is another website, so the browser must really load a new page. `redirectToPayment(url)` (utils/redirect.js) does that, but only for `https://` URLs: a `javascript:` or `http://` URL is refused, so a bug or a tampered response can never run code or downgrade the connection.

## 3. Coming back proves nothing

Stripe sends the customer to `/order-success/:id`. But **anyone can type that URL**. So the success page never says "paid" because of the URL. It asks the server, and the server knows only what Stripe's **signed webhook** told it. Because the webhook may arrive a few seconds after the redirect, the page **polls** (`PAYMENT_POLL_INTERVAL_MS` = 3 s, up to `PAYMENT_POLL_MAX_TRIES` = 10):

| Server says                  | Page shows                                          |
| ---------------------------- | --------------------------------------------------- |
| `paymentStatus: 'pending'`   | "Confirming your payment…" (spinner, keeps polling) |
| `paymentStatus: 'paid'`      | "Thank you for your order!"                         |
| `paymentStatus: 'failed'`    | "Payment failed" + link to the order                |
| still pending after 10 tries | "Payment not confirmed yet" (polling stops)         |

The timer is created in `useEffect` and cleared in its clean-up, so leaving the page stops polling.

## 4. When things go wrong

| Situation                              | What happens                                                                              |
| -------------------------------------- | ----------------------------------------------------------------------------------------- |
| Order created but Stripe session fails | toast + go to the order page, which shows **Pay now** (the order exists, unpaid)          |
| Customer presses "back" on Stripe      | Stripe's `cancel_url` is `/account/orders/:id` → **Pay now** is there                     |
| Customer never pays                    | the server's cron cancels unpaid card orders later and returns the stock                  |
| Email not verified (403)               | the page marks the user unverified → notice + yellow banner + "Resend verification email" |
| Item sold out meanwhile (409)          | the list of problem items + "Go to cart"                                                  |

## 5. What the frontend _may_ decide

UX only: hiding "Pay now" when the order is not an unpaid card order, hiding "Cancel order" after `confirmed`, disabling the Card radio when `VITE_PAYMENT_CARD_ENABLED` is not `'true'`. The server checks the same rules again and answers 400 if someone forces the request.

## Checklist for any payment UI

- [ ] No amounts in requests; server calculates.
- [ ] Card data only on the provider's page (Stripe), never in our inputs.
- [ ] External redirects only to `https://` URLs from our API.
- [ ] "Paid" comes from the server (webhook), never from a URL or query parameter.
- [ ] Every failure path leaves the customer a way to retry.

See also: [10 – Frontend security](10-frontend-security.md), [15 – Multi-step forms](15-multi-step-forms-and-wizard-state.md).
