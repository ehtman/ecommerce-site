# Write a review – /product/:slug (Write a review form)

A logged-in customer whose eligibility answer says canReview picks 1 to 5 stars, may add a title, writes a comment and submits. The client checks the form with Zod, then the server checks again and saves the review.

```mermaid
flowchart TD
    U["Customer chooses stars, types title + comment<br/>clicks Submit review"] --> FORM["ReviewForm in ReviewSection.jsx<br/>useForm zodResolver reviewSchema<br/>defaults rating 0, title empty, comment empty"]
    FORM --> STARS["Controller name=rating<br/>RatingStars input mode = RatingInput radio group"]
    STARS --> HS["handleSubmit onSubmit"]
    HS --> Z["reviewSchema utils/validators.js<br/>rating int 1-5, title trim max 80 optional, comment trim 10-1000"]
    Z --> ZV{"Valid?"}
    ZV -->|No| ZE["Field errors under inputs<br/>Choose a rating, Title must be at most 80 characters, Comment must be 10-1000 characters"]
    ZE --> STOP["no request sent"]
    ZV -->|Yes| SUB["isSubmitting true<br/>button loading, stars disabled"]
    SUB --> SAVE["onSave values = handleCreate"]
    SAVE --> API["reviewApi.create productId, values<br/>api/productApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["POST /api/products/:id/reviews<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success res.message<br/>Thank you for your review"]
    S2 --> RA["refreshAll: setPage 1, setVersion v+1"]
    RA --> RL["list + eligibility effects run again<br/>side box now shows Your review"]
    RA --> RP["onRatingChange = reloadProduct ProductDetailPage.jsx<br/>productApi.getBySlug slug"]
    RP --> RPQ{"Same product _id?"}
    RPQ -->|Yes| RPS["setResult with new product<br/>summary stars + count update, no skeleton"]
    RPQ -->|No| RPK["keep current result"]
    RP -.->|"rejected"| RPC["Promise.resolve onRatingChange .catch ignores<br/>old summary stays"]
    OK -->|No| E0{"401 and had token?"}
    E0 -->|Yes| E401["onUnauthorized<br/>createSessionExpiredHandler api/sessionExpired.js"]
    E0 -->|No| E1["toApiError: status, message, errors"]
    E401 --> E1
    E1 --> E2{"status 409 or 403?"}
    E2 -->|Yes| E3["setVersion v+1<br/>eligibility asked again"]
    E2 -->|No| E4["rethrow err"]
    E3 --> E4
    E4 --> E5["ReviewForm onSubmit catch<br/>applyServerErrors err, setError: field errors under inputs"]
    E5 --> E6["toast.error err.message"]
```

**Files involved:** `src/components/product/ReviewSection.jsx` (ReviewForm, handleCreate, refreshAll), `src/utils/validators.js` (reviewSchema), `src/utils/constants.js` (REVIEW_LIMITS), `src/components/common/RatingStars.jsx` (RatingInput radio group), `src/components/common/Input.jsx` (Input, Textarea), `src/api/productApi.js` (reviewApi.create, productApi.getBySlug), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/api/sessionExpired.js` (createSessionExpiredHandler), `src/utils/format.js` (applyServerErrors), `src/pages/public/ProductDetailPage.jsx` (reloadProduct).
