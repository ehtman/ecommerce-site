# 15 – Multi-step forms and wizard state

A **wizard** splits one big task into small steps: _address → payment → review_. Each step asks for ONE decision, so the task feels short, works on a phone and has fewer mistakes. Checkout (`pages/customer/CheckoutPage.jsx`) is our wizard.

## The three questions of every wizard

| Question                              | Our answer                                                                                      |
| ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Where does the **current step** live? | `state.checkout.step` in Redux (1, 2 or 3)                                                      |
| Where do the **choices** live?        | `state.checkout`: `addressId`, `paymentMethod`, `note`, `couponCode`                            |
| What survives a **refresh**?          | Everything in `state.checkout`, copied to `sessionStorage` by `persistCheckout()` (store/index) |

### Why Redux and not `useState`?

`useState` lives inside one component and disappears when it unmounts. The checkout choices must survive:

- leaving the page (customer checks the cart and comes back),
- a modal (the "Add new address" form),
- **F5** (refresh): a new store reads them back (`initialState: loadCheckout`, a _lazy initializer_).

Short-lived UI flags stay in `useState`: "is the coupon request running?", "which items failed with 409?", "is the modal open?".

### Why `sessionStorage` and not `localStorage`?

`sessionStorage` lives as long as the **browser tab**. A refresh keeps the progress; a new tab or tomorrow's visit starts clean. An abandoned checkout from last week would only confuse.

## Store choices, not results

```js
// ✅ what we store
{ step: 3, addressId: 'a2', paymentMethod: 'COD', note: '', couponCode: 'WELCOME10' }
// ❌ what we do NOT store
{ discount: 450, total: 4250 }
```

Prices, discounts and totals belong to the **server**. A stored copy would go stale (prices change, coupons expire). After a refresh we only know the coupon _code_, so the page asks the server again (`couponApi.validate`) and silently drops it when it is no longer valid.

## Derive, don't trust, the current step

A remembered step can be impossible: "step 3" but the chosen address was deleted. So the page **derives** the step it shows:

```js
const address = addresses.find((a) => a._id === checkout.addressId);
const step = address ? checkout.step : 1; // no address → you are on step 1, whatever Redux says
```

and when it auto-selects another address, it sends the customer back to step 1 to confirm it. Rule: _stored state is a wish; rendered state is checked._

## Validating step by step

| Step    | Rule                            | How the UI enforces it                                         |
| ------- | ------------------------------- | -------------------------------------------------------------- |
| Address | an address must be chosen       | "Continue" disabled + "Add a shipping address to continue."    |
| Payment | card only when `CARD_ENABLED`   | the Card radio is disabled and says "Not available right now." |
| Review  | coupon code 3–20 letters/digits | `couponCodeSchema` (Zod) **before** any request                |
|         | email verified, no cart issues  | "Place order" disabled + a notice with "Resend verification"   |
|         | note ≤ 300 characters           | `maxLength` on the textarea                                    |

Each step validates only **its own** fields. The server validates everything again when the order is placed (it is the only judge).

## Accessibility of a wizard

- The progress bar is an `<ol aria-label="Checkout steps">`; the current item has `aria-current="step"`.
- Choices are real radio buttons inside a `<fieldset>` with a `<legend>`, so arrow keys and screen readers work.
- Error lists (409) and the verify notice use `role="alert"` so they are announced.
- "Back" and "Change" buttons let users move freely; nothing is lost when going back.

## Try it

1. Go to step 3, type a note, press F5 → you are still on step 3 with your note (DevTools → Application → Session Storage → `checkout`).
2. Apply `WELCOME10`, refresh → the coupon is re-checked by the server.
3. In Session Storage, change `addressId` to `"x"` and refresh → back on step 1 with the default address.

See also: [05 – Redux Toolkit](05-redux-toolkit-state.md), [07 – Forms and validation](07-forms-and-validation-rhf-zod.md), [16 – Payments from the frontend](16-payments-from-the-frontend.md).
