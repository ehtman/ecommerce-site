# Edit category – /admin/categories

The admin clicks the pencil of a category, changes the dialog form and clicks Save. The category itself is never offered as its own parent.

```mermaid
flowchart TD
    U["Admin clicks Edit category name<br/>CategoriesPage.jsx row action"] --> SE["setEditing c"]
    SE --> MD["Modal open, title Edit category"]
    MD --> CF["CategoryForm category = c<br/>defaults from c: parent id from populated object or id,<br/>sortOrder with ??, isActive with ??"]
    CF --> PO["parents = top-level categories except c itself"]
    PO --> AC{"Admin action"}
    AC -->|Cancel| CX["onCancel: setEditing null<br/>nothing sent"]
    AC -->|Save| HS["handleSubmit + zodResolver categorySchema<br/>utils/validators.js"]
    HS --> ZV{"Valid?"}
    ZV -->|No| ZE["field errors under inputs"]
    ZV -->|Yes| BD["onSubmit: body = values<br/>parent empty string becomes null"]
    BD --> API["adminApi.updateCategory category._id, body<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["PUT /api/categories/:id<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success res.message"]
    S2 --> S3["onSaved: setEditing null, Modal closes"]
    S3 --> S4["reload: GET /api/admin/categories again"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: applyServerErrors err, setError"]
    E2 -->|No| E4
    E4 --> E5["toast.error err.message<br/>dialog stays open"]
```

**Files involved:** `src/pages/admin/CategoriesPage.jsx` (editing state, CategoryForm, onSaved), `src/utils/validators.js` (categorySchema), `src/components/common/Modal.jsx`, `src/api/adminApi.js` (updateCategory), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/utils/format.js` (applyServerErrors), `src/hooks/useRequest.js` (reload).
