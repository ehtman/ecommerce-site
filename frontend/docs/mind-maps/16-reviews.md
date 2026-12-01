# Mind map – 16 Reviews

Following [00 – How to think (frontend)](00-how-to-think-frontend.md).

```mermaid
mindmap
  root((16 Reviews))
    Journeys
      Anyone reads reviews, pages through them
      Guest → "log in to write a review" → back to the product
      Customer with a delivered order writes ONE review
      Customer edits or deletes their review
      Admin sees reviews, cannot write
    API
      GET /products/:id/reviews?page&limit
      GET /products/:id/reviews/eligibility
      POST /products/:id/reviews
      PUT /reviews/:id
      DELETE /reviews/:id
    Screens
      ReviewSection under ProductDetailPage
      summary · list · pagination · side box
    State
      local useState only
      list keyed by product+page+version
      eligibility keyed by product+user+version
      product summary owned by the page
    Components
      RatingStars input mode = radio group
      ReviewForm create + edit
      ConfirmDialog for delete
    Tests
      MSW in-memory review db
      keyboard rating
      eligibility per visitor type
      409, 400 fields, 404, 500
```

## 1. Users and journeys

| Actor                              | Can                                               | Must never                                  |
| ---------------------------------- | ------------------------------------------------- | ------------------------------------------- |
| Guest                              | read reviews, page through them, go to log in     | see a review form                           |
| Customer, nothing delivered        | read, see WHY they can't review yet               | send a review (server says 403)             |
| Customer, delivered, not reviewed  | write one review (rating, optional title, text)   | write a second one (server says 409)        |
| Customer who reviewed this product | see "Your review", edit it, delete it (confirmed) | edit or delete someone else's (server 404)  |
| Admin                              | read reviews                                      | write a review (moderation is in branch 17) |

Key journey: _customer opens a product they received → the side box asks the server → form → 5 stars with the keyboard → submit → toast, the summary at the top moves from 4.0 · 7 to 4.1 · 8, their review is first in the list, the form turns into "Your review" with Edit / Delete._

## 2. API contract (reference server `server/src/modules/reviews`)

| Method + path                           | Who               | Body / query                                   | `data` on success                                                | Typical errors                                           |
| --------------------------------------- | ----------------- | ---------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------- |
| GET `/products/:id/reviews`             | anyone            | `page`, `limit` (default 5)                    | reviews (+ `meta: { page, limit, total, pages }`)                | 400 bad id                                               |
| GET `/products/:id/reviews/eligibility` | logged in         | –                                              | `{ canReview: true }` or `{ canReview: false, reason, review? }` | 401                                                      |
| POST `/products/:id/reviews`            | customer          | `rating` 1–5, `title?` ≤ 80, `comment` 10–1000 | the review (201)                                                 | 400 fields, 403 not delivered, 404, 409 already reviewed |
| PUT `/reviews/:id`                      | customer (author) | same as POST                                   | the review                                                       | 400, 404 not yours                                       |
| DELETE `/reviews/:id`                   | author or admin   | –                                              | null                                                             | 404                                                      |

The product's `ratingAverage` / `ratingCount` are recalculated **by the server** after every create, edit and delete.

## 3. Rules the UI must respect

- R1 (BR-07): only customers with a **delivered** order may review, once per product. The UI shows what the server's eligibility answer says; it never guesses.
- R2: the server is still the judge: a stale page (another tab) can get 409 / 403 → show the message and ask for eligibility again.
- R3: the summary comes from the product, not from counting the list (the list is only one page).
- R4: the rating input must work with mouse, touch **and keyboard**, and be announced correctly by screen readers.
- R5: the form uses the server's limits and messages (`REVIEW_LIMITS`, `reviewSchema`).
- R6: deleting asks first.

## 4. State decisions

| Data                       | Where                                                | Why                                        |
| -------------------------- | ---------------------------------------------------- | ------------------------------------------ |
| reviews page + meta        | `useState` in ReviewSection (with its key)           | nobody else needs it                       |
| eligibility (+ own review) | `useState` in ReviewSection (with its key)           | depends on product AND user                |
| current page, version      | `useState`                                           | `version++` = "fetch again after a change" |
| editing, confirm open      | `useState`                                           | one component only                         |
| rating/title/comment       | React Hook Form (`Controller` for stars)             | validation + errors for free               |
| product summary            | ProductDetailPage (`onRatingChange={reloadProduct}`) | the page owns the product                  |

## 5. Error cases → what the user sees

| Case                          | UI                                                                 |
| ----------------------------- | ------------------------------------------------------------------ |
| no stars / short comment      | messages under the fields, stars marked `aria-invalid`, no request |
| server field error (400)      | message under the matching input + toast                           |
| already reviewed (409)        | toast + side box refreshes to "Your review"                        |
| not delivered (403)           | toast + side box refreshes to the reason                           |
| edit fails (404)              | toast, the form stays open                                         |
| delete fails                  | toast, the dialog stays open                                       |
| list / eligibility fail (5xx) | red alert text in that area only, the rest of the page works       |

## 6. Tests (what proves it)

See [the module guide](../modules/16-reviews.md#tests). 29 new tests, 179 in total, ~98% line coverage.
