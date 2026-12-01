# Module 16 – Reviews

Customers who received a product can rate and review it; everyone can read the reviews. All of it lives in one component, **`ReviewSection`**, at the bottom of the product page.

Thinking first: [mind map 16](../mind-maps/16-reviews.md). New concept: [17 – Accessible custom inputs and server eligibility](../concepts/17-accessible-inputs-and-server-eligibility.md).

## What you can do after this branch

- Read a product's reviews, newest first, 5 per page, with the average and count on top
- As a guest: follow "Log in to write a review" and come back to the same product
- As a customer with a delivered order: write one review (stars, optional title, comment)
- Choose the stars with the mouse **or the keyboard** (arrows, Home, End)
- See, edit and delete your own review (delete asks first)
- See why you cannot review yet ("…after it is delivered to you")

## Where it shows

| URL              | Guard | Layout     | Page                                              |
| ---------------- | ----- | ---------- | ------------------------------------------------- |
| `/product/:slug` | –     | MainLayout | ProductDetailPage (branch 13) → **ReviewSection** |

`ProductDetailPage` passes `product` and `onRatingChange={reloadProduct}` (its own "fetch the product again" function, run without the loading skeleton).

```mermaid
flowchart TD
  PDP[ProductDetailPage] --> RS[ReviewSection]
  RS --> SUM[Summary: RatingStars + "4.0 out of 5 · 7 reviews"]
  RS --> LIST[Review list + Pagination]
  RS --> BOX{Side box}
  BOX -->|guest| LOGIN[Log in link]
  BOX -->|admin| ONLY[Only customers can review]
  BOX -->|customer| EL[GET eligibility]
  EL -->|canReview| FORM[ReviewForm: RatingStars input mode]
  EL -->|review| MINE[Your review + Edit / Delete]
  EL -->|reason| WHY[Reason text]
  MINE --> EDIT[ReviewForm prefilled]
  MINE --> CONF[ConfirmDialog]
```

## State shape (local, no Redux)

```js
// inside ReviewSection
page: 1,
version: 0,                                   // ++ after create / edit / delete → refetch
list: { key: 'productId:page:version' | null, reviews: [], meta: { page, limit, total, pages } | null, error: '' },
eligibility: { key: 'productId:userId:version' | null, data: { canReview, reason?, review? } | null, error: '' },
editing: false,
confirmOpen: false,
deleting: false,
// loading = (key we want) !== (key we have)
```

## Data flows

### Write a review

```mermaid
sequenceDiagram
  actor U as Customer
  participant RF as ReviewForm
  participant Z as Zod (reviewSchema)
  participant RS as ReviewSection
  participant API as API
  participant PDP as ProductDetailPage
  U->>RF: stars (keyboard/mouse), title, comment → Submit
  RF->>Z: validate
  alt invalid
    Z-->>RF: "Choose a rating" / "Comment must be 10–1000 characters" (no request)
  else valid
    RF->>RS: onSave(values)
    RS->>API: POST /products/:id/reviews
    alt 201
      API-->>RS: "Thank you for your review"
      RS->>U: toast
      RS->>RS: page = 1, version++ → refetch list + eligibility
      RS->>PDP: onRatingChange() → GET /products/:slug → new average/count
    else 409 / 403
      API-->>RS: message
      RS->>RS: version++ (eligibility is stale)
      RS-->>RF: throw → toast(message)
    else 400 fields
      RS-->>RF: throw → messages under inputs + toast
    end
  end
```

### Edit / delete

- **Edit**: "Edit" → the same `ReviewForm`, prefilled → `PUT /reviews/:id` → toast "Review updated" → back to "Your review", refetch, page reload of the product.
- **Delete**: "Delete" → `ConfirmDialog` → `DELETE /reviews/:id` → toast "Review deleted" → the write form returns (still eligible), summary goes back.

## Files map (build order)

| Layer      | Files                                                                                                                                                                              |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Utils      | `src/utils/constants.js` (`REVIEW_LIMITS`, `REVIEWS_PER_PAGE`, `RATING_LABELS`), `src/utils/validators.js` (`reviewSchema`)                                                        |
| API        | `src/api/productApi.js` → `reviewApi` (list, eligibility, create, update, remove)                                                                                                  |
| Components | `src/components/common/RatingStars.jsx` (input mode `RatingInput`), `src/components/product/ReviewSection.jsx`                                                                     |
| Pages      | `src/pages/public/ProductDetailPage.jsx` (mounts `<ReviewSection product onRatingChange={reloadProduct} />`)                                                                       |
| Tests      | `tests/msw/fixtures/reviews.js`, `tests/msw/handlers/reviews.js`, `tests/unit/reviews.test.js`, `tests/components/RatingStars.test.jsx`, `tests/components/ReviewSection.test.jsx` |

## Tests

| File                                      | Covers                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/unit/reviews.test.js`              | `reviewSchema` (rating 0 / 6 / 3.5, title > 80, comment trimmed < 10 and > 1000), `reviewApi` list meta, 401 / 403                                                                                                                                                                                                                                                     |
| `tests/components/RatingStars.test.jsx`   | display label; radio group name, roving tabindex (one Tab stop), arrows + wrap, Home/End, Space, click, hover preview, error link, disabled                                                                                                                                                                                                                            |
| `tests/components/ReviewSection.test.jsx` | list + page 2, empty, list error; guest (no eligibility request, login redirect), admin, not delivered, already reviewed, eligibility error; client validation (no POST), create with keyboard + summary 4.0·7 → 4.1·8, 409 refresh, 400 field error; edit (prefilled, keyboard, summary), cancel, 404; delete with confirm (summary back, form returns), delete error |

The mock API keeps reviews in memory and recalculates the product's rating like the server, so the "summary updates" tests are real. `resetReviewsDb()` runs before each test.

Run: `npm test` · coverage: `npm run test:coverage` (gate 85% lines; 179 tests, ~98% lines).

## Try it (manual)

1. Start `_refserver` and `npm run dev` ([setup guide](../guides/setup-local.md)).
2. Open any product logged out: reviews and "Log in to write a review".
3. Log in as a customer who has **no** delivered order with it: you see the reason.
4. As admin, mark an order with this product **delivered** (branch 17, or Swagger), then come back: the form appears.
5. Unplug the mouse: Tab to the stars, use → and End, Tab to the comment, Enter on Submit.
6. Watch the Network tab: `POST …/reviews`, then `GET …/reviews?page=1`, `GET …/eligibility` and `GET /products/:slug`.
7. Edit, then delete your review and watch the average change.

## Exercises

1. Show a rating breakdown (how many 5★, 4★…) above the list. Which endpoint would you need?
2. Add a "Sort by: newest / highest rating" select. Where does the sort belong: client or server? Why?
3. Count the comment's characters live under the textarea ("42 / 1000").
4. After creating a review, move the keyboard focus to the "Your review" heading. Why does that help screen-reader users?
5. Make the hover preview also work with keyboard focus (without changing the value).
