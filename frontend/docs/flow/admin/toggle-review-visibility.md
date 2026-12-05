# Hide or show review – /admin/reviews

The admin clicks the eye button of a review. The review is hidden (or shown again) at once, without a confirmation, because hiding is reversible. The server recalculates the product's rating.

```mermaid
flowchart TD
    U["Admin clicks Hide or Show review by name<br/>ReviewsPage.jsx eye button"] --> TV["toggleVisibility r"]
    TV --> API["adminApi.setReviewVisibility r._id, not r.isVisible<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["PATCH /api/admin/reviews/:id/visibility<br/>body isVisible<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success res.message"]
    S2 --> S3["reload: GET /api/admin/reviews again<br/>badge and eye icon flip"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: toast.error err.message"]
    E2 -->|No| E4
```

**Files involved:** `src/pages/admin/ReviewsPage.jsx` (toggleVisibility), `src/api/adminApi.js` (setReviewVisibility), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/hooks/useRequest.js` (reload).
