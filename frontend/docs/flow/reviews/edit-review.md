# Edit review – /product/:slug (Your review, Edit)

A customer who already reviewed the product sees their review in the side box (sent by the eligibility answer) and clicks Edit. The same ReviewForm opens prefilled; on save the server lets only the author update it.

```mermaid
flowchart TD
    U["Customer clicks Edit<br/>Your review box"] --> SE["setEditing true"]
    SE --> FORM["ReviewForm Edit your review<br/>initial=myReview = eligibility.data.review<br/>zodResolver reviewSchema"]
    FORM --> CQ{"Cancel clicked?"}
    CQ -->|Yes| CAN["setEditing false<br/>back to Your review card"]
    CQ -->|"No, Save changes"| HS["handleSubmit onSubmit"]
    HS --> Z["reviewSchema utils/validators.js<br/>rating int 1-5, title trim max 80 optional, comment trim 10-1000"]
    Z --> ZV{"Valid?"}
    ZV -->|No| ZE["Field errors under inputs<br/>no request sent"]
    ZV -->|Yes| SUB["isSubmitting true<br/>Save changes loading, Cancel disabled"]
    SUB --> SAVE["onSave values = handleUpdate"]
    SAVE --> API["reviewApi.update myReview._id, values<br/>api/productApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["PUT /api/reviews/:id<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success res.message<br/>Review updated"]
    S2 --> S3["setEditing false"]
    S3 --> RA["refreshAll: setPage 1, setVersion v+1<br/>list + eligibility fetched again"]
    RA --> RP["onRatingChange = reloadProduct ProductDetailPage.jsx<br/>productApi.getBySlug, setResult if same _id"]
    RP -.->|"rejected"| RPC["catch ignores, old summary stays"]
    OK -->|No| E0{"401 and had token?"}
    E0 -->|Yes| E401["onUnauthorized<br/>createSessionExpiredHandler api/sessionExpired.js"]
    E0 -->|No| E1["toApiError: status, message, errors"]
    E401 --> E1
    E1 --> E2["handleUpdate does not catch, error reaches ReviewForm"]
    E2 --> E3["onSubmit catch: applyServerErrors err, setError"]
    E3 --> E4["toast.error err.message<br/>form stays open"]
```

**Files involved:** `src/components/product/ReviewSection.jsx` (Edit button, ReviewForm, handleUpdate, refreshAll), `src/utils/validators.js` (reviewSchema), `src/components/common/RatingStars.jsx` (RatingInput), `src/api/productApi.js` (reviewApi.update, productApi.getBySlug), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/api/sessionExpired.js` (createSessionExpiredHandler), `src/utils/format.js` (applyServerErrors), `src/pages/public/ProductDetailPage.jsx` (reloadProduct).
