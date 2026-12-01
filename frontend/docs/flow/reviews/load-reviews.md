# Load reviews – /product/:slug (Customer reviews section)

When a product page shows a product, its review section loads one page of visible reviews (newest first, 5 per page). Anyone may see them, guests included. Changing the page, or any review change (version + 1), loads again.

```mermaid
flowchart TD
    U["Visitor opens /product/:slug"] --> PDP["ProductDetailPage.jsx<br/>product loaded via productApi.getBySlug"]
    PDP --> PD["ProductDetails key=product._id<br/>passes product + onRatingChange=reloadProduct"]
    PD --> RS["ReviewSection.jsx<br/>page=1, version=0"]
    RS --> SUM["Summary from product<br/>RatingStars ratingAverage + ratingCount, or No ratings yet"]
    RS --> KEY["listKey = productId:page:version<br/>listLoading = list.key !== listKey"]
    PG["User clicks Pagination<br/>onChange=setPage"] --> KEY
    VER["refreshAll after create, edit, delete<br/>setPage 1 + setVersion v+1"] --> KEY
    KEY --> EFF["useEffect deps productId, page, listKey<br/>let ignore = false"]
    EFF --> API["reviewApi.list productId, page + limit REVIEWS_PER_PAGE 5<br/>api/productApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token if logged in"]
    AX --> BE["GET /api/products/:id/reviews?page&limit<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> IG1{"ignore set by clean-up?"}
    IG1 -->|Yes| DROP["late answer for an old key is dropped"]
    IG1 -->|No| S2["setList key=listKey, reviews=res.data, meta=res.meta, error empty"]
    OK -->|No| E0{"401 and had token?"}
    E0 -->|Yes| E401["onUnauthorized<br/>createSessionExpiredHandler api/sessionExpired.js"]
    E0 -->|No| E1["toApiError: status, message, errors"]
    E401 --> E1
    E1 --> IG2{"ignore set by clean-up?"}
    IG2 -->|Yes| DROP
    IG2 -->|No| E2["setList key=listKey, reviews empty, meta null, error=err.message"]
    S2 --> R{"What to render?"}
    E2 --> R
    R -->|"loading and list.key null"| SK["Two Skeleton cards"]
    R -->|"list.error"| ER["Error text role=alert"]
    R -->|"no reviews"| EMP["No reviews yet."]
    R -->|"reviews"| LI["ul Reviews: ReviewItem per review<br/>stars, date, title, comment, name, Verified buyer<br/>Your review badge when r.user._id = user._id"]
    LI --> PAG["Pagination page=meta.page, pages=meta.pages"]
    EMP --> PAG
    ER --> PAG
```

**Files involved:** `src/pages/public/ProductDetailPage.jsx` (renders ProductDetails with onRatingChange), `src/components/product/ReviewSection.jsx` (list state, listKey, list effect, ReviewItem), `src/api/productApi.js` (reviewApi.list), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/api/sessionExpired.js` (createSessionExpiredHandler), `src/utils/constants.js` (REVIEWS_PER_PAGE), `src/utils/format.js` (formatDate), `src/components/common/RatingStars.jsx` (display mode), `src/components/common/Pagination.jsx` (page change), `src/components/common/Skeleton.jsx` (loading).
