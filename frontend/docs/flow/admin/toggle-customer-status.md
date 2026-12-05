# Activate or deactivate customer – /admin/customers/:id

On the customer page the admin clicks Deactivate (or Activate) and confirms. The request flips `isActive`; a deactivated customer is logged out and cannot log in until activated again.

```mermaid
flowchart TD
    U["Admin clicks Deactivate or Activate<br/>CustomerDetailPage.jsx PageHeader"] --> SC["setConfirm true"]
    SC --> CD["ConfirmDialog<br/>danger = user.isActive<br/>title and message depend on user.isActive"]
    CD -->|Back| CB["onClose: setConfirm false<br/>nothing sent"]
    CD -->|"Deactivate or Activate"| TG["toggle<br/>setBusy true"]
    TG --> API["adminApi.setCustomerStatus id, not user.isActive<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["PATCH /api/admin/users/:id/status<br/>body isActive<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success res.message"]
    S2 --> S3["setConfirm false"]
    S3 --> S4["reload: GET /api/admin/users/:id again<br/>badge and button flip"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: toast.error err.message"]
    E2 -->|No| E4
    S4 --> FIN["finally: setBusy false"]
    E4 --> FIN
```

**Files involved:** `src/pages/admin/CustomerDetailPage.jsx` (confirm state, toggle), `src/components/common/Modal.jsx` (ConfirmDialog), `src/api/adminApi.js` (setCustomerStatus), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/hooks/useRequest.js` (reload).
