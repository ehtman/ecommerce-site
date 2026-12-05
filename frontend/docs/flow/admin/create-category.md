# Create category – /admin/categories

The admin clicks "Add category", fills the dialog form and clicks Save. Only top-level categories are offered as a parent (two levels at most). On success the dialog closes and the list reloads.

```mermaid
flowchart TD
    U["Admin clicks Add category<br/>CategoriesPage.jsx PageHeader"] --> SE["setEditing empty object"]
    SE --> MD["Modal open, title Add category<br/>components/common/Modal.jsx"]
    MD --> CF["CategoryForm category null<br/>defaults: name, description empty, parent empty,<br/>sortOrder 0, isActive true"]
    CF --> PO["parents = categories without parent<br/>Parent select: None top level + parents"]
    PO --> AC{"Admin action"}
    AC -->|Cancel| CX["onCancel: setEditing null<br/>nothing sent"]
    AC -->|Save| HS["handleSubmit + zodResolver categorySchema<br/>utils/validators.js"]
    HS --> ZV{"Valid?"}
    ZV -->|No| ZE["field errors<br/>name 2-50, description max 300, sortOrder 0-1000 whole"]
    ZV -->|Yes| BD["onSubmit: body = values<br/>parent empty string becomes null = top level"]
    BD --> API["adminApi.createCategory body<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["POST /api/categories<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success res.message"]
    S2 --> S3["onSaved: setEditing null, Modal closes"]
    S3 --> S4["reload: GET /api/admin/categories again"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: applyServerErrors err, setError<br/>e.g. Category name already exists under Name"]
    E2 -->|No| E4
    E4 --> E5["toast.error err.message<br/>dialog stays open"]
```

**Files involved:** `src/pages/admin/CategoriesPage.jsx` (editing state, CategoryForm, onSaved), `src/utils/validators.js` (categorySchema), `src/components/common/Modal.jsx` (Modal), `src/components/common/Input.jsx` (Input, Textarea, Select, Checkbox), `src/api/adminApi.js` (createCategory), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/utils/format.js` (applyServerErrors), `src/hooks/useRequest.js` (reload).
