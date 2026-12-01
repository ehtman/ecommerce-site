# Delete coupon – /admin/coupons

The admin clicks the bin icon of a coupon and confirms. The server deletes it, or deactivates it instead when it was already used; the toast shows the server's message.

```mermaid
flowchart TD
    U["Admin clicks Delete code<br/>CouponsPage.jsx row action"] --> D1["setDeleting c"]
    D1 --> CD["ConfirmDialog<br/>Delete code?, used coupons are deactivated instead"]
    CD -->|Back| CB["onClose: setDeleting null<br/>nothing sent"]
    CD -->|Delete| RM["remove<br/>setBusy true"]
    RM --> API["adminApi.deleteCoupon deleting._id<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["DELETE /api/admin/coupons/:id<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success res.message<br/>Coupon deleted, or deactivated because already used"]
    S2 --> S3["setDeleting null"]
    S3 --> S4["reload: GET /api/admin/coupons again"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: toast.error err.message"]
    E2 -->|No| E4
    S4 --> FIN["finally: setBusy false"]
    E4 --> FIN
```

**Files involved:** `src/pages/admin/CouponsPage.jsx` (deleting state, remove), `src/components/common/Modal.jsx` (ConfirmDialog), `src/api/adminApi.js` (deleteCoupon), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/hooks/useRequest.js` (reload).
