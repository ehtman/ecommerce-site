# Delete product – /admin/products

On the Products page the admin clicks the bin icon of a row and confirms. The server deletes the product, or deactivates it instead when it appears in an order; the toast shows the server's message either way.

```mermaid
flowchart TD
    U["Admin clicks Delete product name<br/>ProductsPage.jsx row action"] --> D1["setDeleting p"]
    D1 --> CD["ConfirmDialog open<br/>Delete name?, deactivated-instead warning"]
    CD -->|Back| CB["onClose: setDeleting null<br/>nothing sent"]
    CD -->|Delete| RM["remove<br/>setBusy true, button loading"]
    RM --> API["adminApi.deleteProduct deleting._id<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["DELETE /api/products/:id<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success res.message<br/>Product deleted, or deactivated because it has orders"]
    S2 --> S3["setDeleting null, dialog closes"]
    S3 --> S4["reload: useRequest version + 1<br/>GET /api/admin/products again"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: toast.error err.message<br/>dialog stays open"]
    E2 -->|No| E4
    S4 --> FIN["finally: setBusy false"]
    E4 --> FIN
```

**Files involved:** `src/pages/admin/ProductsPage.jsx` (deleting state, remove), `src/components/common/Modal.jsx` (ConfirmDialog), `src/api/adminApi.js` (deleteProduct), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/hooks/useRequest.js` (reload).
