# Delete review (admin) – /admin/reviews

The admin clicks the bin button of a review and confirms. The review is deleted for good and the server recalculates the product's rating. The admin page calls the shared `DELETE /api/reviews/:id` route.

```mermaid
flowchart TD
    U["Admin clicks Delete review by name<br/>ReviewsPage.jsx bin button"] --> D1["setDeleting r"]
    D1 --> CD["ConfirmDialog<br/>Delete review?, cannot be undone"]
    CD -->|Back| CB["onClose: setDeleting null<br/>nothing sent"]
    CD -->|Delete| RM["remove<br/>setBusy true"]
    RM --> API["adminApi.deleteReview deleting._id<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["DELETE /api/reviews/:id<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["toast.success Review deleted"]
    S1 --> S2["setDeleting null"]
    S2 --> S3["reload: GET /api/admin/reviews again"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: toast.error err.message"]
    E2 -->|No| E4
    S3 --> FIN["finally: setBusy false"]
    E4 --> FIN
```

**Files involved:** `src/pages/admin/ReviewsPage.jsx` (deleting state, remove), `src/components/common/Modal.jsx` (ConfirmDialog), `src/api/adminApi.js` (deleteReview), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/hooks/useRequest.js` (reload).
