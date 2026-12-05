# Delete review – /product/:slug (Your review, Delete)

A customer who already reviewed the product clicks Delete on their review and confirms in a dialog. The review is removed, then the list, the eligibility answer and the product rating are loaded again.

```mermaid
flowchart TD
    U["Customer clicks Delete<br/>Your review box"] --> OPEN["setConfirmOpen true"]
    OPEN --> DLG["ConfirmDialog components/common/Modal.jsx<br/>Delete your review?"]
    DLG --> CH{"Which button?"}
    CH -->|"Back or close"| CL["onClose: setConfirmOpen false"]
    CH -->|"Delete review"| HD["onConfirm = handleDelete<br/>setDeleting true, button loading"]
    HD --> API["reviewApi.remove myReview._id<br/>api/productApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["DELETE /api/reviews/:id<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success res.message<br/>Review deleted"]
    S2 --> S3["setConfirmOpen false"]
    S3 --> RA["refreshAll: setPage 1, setVersion v+1<br/>list + eligibility fetched again"]
    RA --> RP["onRatingChange = reloadProduct ProductDetailPage.jsx<br/>productApi.getBySlug, setResult if same _id"]
    RP -.->|"rejected"| RPC["catch ignores, old summary stays"]
    OK -->|No| E0{"401 and had token?"}
    E0 -->|Yes| E401["onUnauthorized<br/>createSessionExpiredHandler api/sessionExpired.js"]
    E0 -->|No| E1["toApiError: status, message, errors"]
    E401 --> E1
    E1 --> E2["catch: toast.error err.message<br/>dialog stays open"]
    RA --> FIN["finally: setDeleting false"]
    E2 --> FIN
```

**Files involved:** `src/components/product/ReviewSection.jsx` (Delete button, ConfirmDialog, handleDelete, refreshAll), `src/components/common/Modal.jsx` (ConfirmDialog), `src/api/productApi.js` (reviewApi.remove, productApi.getBySlug), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/api/sessionExpired.js` (createSessionExpiredHandler), `src/pages/public/ProductDetailPage.jsx` (reloadProduct).
