# 17 – Accessible custom inputs and UI driven by server eligibility

Branch 16 introduces two ideas you will use again and again:

1. building a **custom input** (five clickable stars) that is still a real, accessible form control;
2. showing or hiding UI based on what the **server says you may do**, instead of guessing in the browser.

---

## Part 1 – Accessible custom inputs

### The problem

A row of star icons is just a picture. If we only add `onClick`, a mouse user can choose a rating, but:

- a keyboard user cannot reach the stars with Tab, or change them;
- a screen-reader user hears "image, image, image…" and has no idea what is chosen;
- the form error ("Choose a rating") is not linked to anything.

### The rule: reuse a pattern people already know

"Choose exactly one of N values" already exists in HTML: **radio buttons**. When a custom control behaves like one, everybody already knows how to use it. The [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) describe the radio group pattern:

| Part          | In `RatingStars` input mode                                                |
| ------------- | -------------------------------------------------------------------------- |
| the group     | `<div role="radiogroup" aria-labelledby="…">` – named "Your rating"        |
| each option   | `<button type="button" role="radio" aria-checked>` – "4 stars, Very good"  |
| one Tab stop  | **roving tabindex**: the checked star has `tabIndex=0`, the others `-1`    |
| keys          | ← ↓ previous, → ↑ next (wrapping), Home = 1, End = 5, Space/Enter = select |
| focus visible | `focus-visible:outline-2` – you always see where you are                   |
| error         | `aria-invalid` + `aria-describedby` → the error text under the stars       |
| decoration    | the `<Star>` SVGs are `aria-hidden` – the button's label says everything   |

```mermaid
flowchart LR
  T[Tab] --> S1["★ 1 (tabIndex 0)"]
  S1 -- "→" --> S2["★★ 2"] -- "→" --> S3["★★★ 3"] -- "→" --> S4 --> S5["★★★★★ 5"]
  S5 -- "→ (wraps)" --> S1
  S1 -- "End" --> S5
  S5 -- "Home" --> S1
  S3 -- Tab --> OUT[next field: Title]
```

Why `<button role="radio">` and not `<span>`? A button is focusable and "clicks" on Space and Enter for free. We only add the arrow keys.

Why not hidden native `<input type="radio">`s? That is a valid choice too (and the browser handles the arrows). We chose explicit ARIA so the code shows every piece of the pattern, and so the behaviour is identical in every browser and in jsdom tests.

### Connecting it to React Hook Form

`register()` only works for elements that behave like a native `<input>` (they have `name`, `value`, `onChange(event)`). Our stars call `onChange(4)` with a number, so we use `Controller`, the bridge between the form library and any custom component:

```jsx
<Controller
  name="rating"
  control={control}
  render={({ field }) => (
    <RatingStars value={field.value} onChange={field.onChange} label="Your rating" />
  )}
/>
```

The default value is `0` ("nothing chosen yet"), and the Zod rule `.min(1, 'Choose a rating')` turns a forgotten rating into a normal validation message.

### How to test it

Test it the way a keyboard user meets it, by role, name and key:

```js
await user.tab(); // into the group
expect(screen.getByRole('radio', { name: '1 star, Poor' })).toHaveFocus();
await user.keyboard('{End}');
expect(screen.getByRole('radio', { name: '5 stars, Excellent' })).toHaveAttribute(
  'aria-checked',
  'true',
);
```

If a test can find the control by its role and name, so can a screen reader.

---

## Part 2 – Conditional UI from server eligibility

### The problem

"Can this person write a review?" depends on data the browser does not have: their orders (must contain this product with status **delivered**) and their existing reviews. Guessing in the browser would be wrong, and could be out of date.

### The rule: ask, then show; the server still decides

```mermaid
sequenceDiagram
  participant RS as ReviewSection
  participant API as API
  alt guest
    RS->>RS: show "Log in to write a review" (no request: no token)
  else admin
    RS->>RS: show "Only customers can review products."
  else customer
    RS->>API: GET /products/:id/reviews/eligibility
    API-->>RS: { canReview: true } → form
    API-->>RS: { canReview: false, reason } → show the reason
    API-->>RS: { canReview: false, reason, review } → "Your review" + Edit / Delete
  end
```

1. **Show what the server allows.** The eligibility answer drives the side box. Its `reason` text comes straight from the server, so the wording is always right.
2. **Hiding is not security.** A hidden form protects nothing: anyone can call the API directly. The server checks the same rule again on `POST` (403 / 409). The UI check is for a good experience; the server check is for correctness.
3. **Handle "it changed in the meantime".** If you write a review in another tab, this tab's eligibility is stale. The `POST` answers 409; we show the message **and fetch eligibility again**, so the box turns into "Your review".
4. **Refresh after every change.** Create, edit and delete all bump a `version` number. The list and eligibility effects depend on it, so they fetch again; the page reloads the product, so the average at the top is the server's new value.

### Loading state without "setState in an effect"

Each answer is stored together with the key it belongs to (`product:page:version`). If the key we want is not the key we have, we are loading:

```js
const listKey = `${productId}:${page}:${version}`;
const listLoading = list.key !== listKey;
```

No extra `setLoading(true)` is needed, and a late answer for an old page is ignored by the effect's clean-up (`ignore = true`).

## Try it

- Tab to the stars and use only the keyboard to write a review.
- Turn on a screen reader (Windows: Narrator, `Ctrl+Win+Enter`) and listen to the stars.
- Write a review in one tab, then submit another in a second tab: you get the 409 path.

See also: [07 – Forms and validation](07-forms-and-validation-rhf-zod.md), [10 – Frontend security](10-frontend-security.md), [module 16](../modules/16-reviews.md).
