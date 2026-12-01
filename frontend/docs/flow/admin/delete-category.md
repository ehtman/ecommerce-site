# Delete category – /admin/categories

The admin clicks the bin icon of a category and confirms. The server refuses to delete a category that still has products or sub-categories; that message is shown in a longer toast.

```mermaid
flowchart TD
    U["Admin clicks Delete category name<br/>CategoriesPage.jsx row action"] --> D1["setDeleting c"]
    D1 --> CD["ConfirmDialog open<br/>Delete name?, products or sub-categories warning"]
    CD -->|Back| CB["onClose: setDeleting null<br/>nothing sent"]
    CD -->|Delete| RM["remove<br/>setBusy true"]
    RM --> API["adminApi.deleteCategory deleting._id<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["DELETE /api/categories/:id<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["toast.success Category deleted"]
    S1 --> S2["setDeleting null"]
    S2 --> S3["reload: GET /api/admin/categories again"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: toast.error err.message, duration 5000<br/>e.g. Cannot delete: 3 products use this category"]
    E2 -->|No| E4
    S3 --> FIN["finally: setBusy false"]
    E4 --> FIN
```

**Files involved:** `src/pages/admin/CategoriesPage.jsx` (deleting state, remove), `src/components/common/Modal.jsx` (ConfirmDialog), `src/api/adminApi.js` (deleteCategory), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/hooks/useRequest.js` (reload).
