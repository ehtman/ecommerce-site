# Review eligibility check – /product/:slug (review side box)

The side box next to the review list decides what this visitor may do. Guests and admins get a fixed message with no request. Logged-in customers ask the server whether they may review the product, and the answer picks the write form, their own review with Edit and Delete, or the reason they cannot review yet.

```mermaid
flowchart TD
    U["Visitor on /product/:slug"] --> RS["ReviewSection.jsx<br/>user = useSelector selectCurrentUser"]
    RS --> G{"user logged in?"}
    G -->|No| GUEST["Card: Log in to write a review<br/>Link /login?redirect=encoded pathname + search"]
    G -->|Yes| C{"user.role is ROLES.CUSTOMER?"}
    C -->|No| ADM["Card: Only customers can review products.<br/>no request sent"]
    C -->|Yes| KEY["eligibilityKey = productId:user._id:version<br/>eligibilityLoading = eligibility.key !== eligibilityKey"]
    KEY --> EFF["useEffect deps productId, eligibilityKey<br/>let ignore = false"]
    EFF --> API["reviewApi.eligibility productId<br/>api/productApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/products/:id/reviews/eligibility<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> IG1{"ignore set by clean-up?"}
    IG1 -->|Yes| DROP["stale answer dropped"]
    IG1 -->|No| S2["setEligibility key, data=res.data<br/>canReview, reason, review?"]
    OK -->|No| E0{"401 and had token?"}
    E0 -->|Yes| E401["onUnauthorized<br/>createSessionExpiredHandler api/sessionExpired.js"]
    E0 -->|No| E1["toApiError: status, message, errors"]
    E401 --> E1
    E1 --> IG2{"ignore set by clean-up?"}
    IG2 -->|Yes| DROP
    IG2 -->|No| E2["setEligibility key, data null, error=err.message"]
    KEY --> LD{"eligibilityLoading?"}
    LD -->|Yes| SK["Skeleton h-40"]
    LD -->|No| ERRQ{"eligibility.error?"}
    S2 --> LD
    E2 --> LD
    ERRQ -->|Yes| ERRB["Could not check if you can review this product.<br/>role=alert"]
    ERRQ -->|No| CR{"data.canReview?"}
    CR -->|Yes| FORM["ReviewForm Write a review<br/>onSave=handleCreate"]
    CR -->|No| MY{"data.review = myReview?"}
    MY -->|"Yes, editing"| EDITF["ReviewForm Edit your review<br/>initial=myReview, onSave=handleUpdate"]
    MY -->|"Yes, not editing"| MINE["Your review: data.reason + ReviewItem mine<br/>Edit and Delete buttons"]
    MY -->|No| REASON["Card with data.reason<br/>e.g. review after delivery"]
```

**Files involved:** `src/components/product/ReviewSection.jsx` (eligibilityKey, eligibility effect, sideBox choice), `src/api/productApi.js` (reviewApi.eligibility), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/api/sessionExpired.js` (createSessionExpiredHandler), `src/store/slices/authSlice.js` (selectCurrentUser), `src/utils/constants.js` (ROLES), `src/components/common/Skeleton.jsx` (loading).
