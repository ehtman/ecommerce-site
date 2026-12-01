# Categories list – /admin/categories

An admin opens the Categories page. All categories (hidden ones too, each with a product count) are loaded and shown as a two-level tree: every parent followed by its children.

```mermaid
flowchart TD
    U["Admin opens /admin/categories<br/>AdminRoute + AdminLayout Suspense, lazy CategoriesPage"] --> P["CategoriesPage.jsx<br/>request = useCallback adminApi.categories"]
    P --> UR["useRequest request<br/>hooks/useRequest.js"]
    UR --> SK["loading true<br/>DataTable skeleton rows"]
    UR --> API["adminApi.categories<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/admin/categories<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["setResult data = rows"]
    S2 --> S3["sorted = top-level rows, each followed by<br/>rows whose parent id matches"]
    S3 --> EM{"rows empty?"}
    EM -->|Yes| S4E["No categories yet"]
    EM -->|No| S4["DataTable<br/>name indented for children, slug, productCount,<br/>Active or Hidden badge, Edit + Delete"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> REJ["Promise.reject apiError"]
    E2 -->|No| REJ
    REJ --> E4["setResult error message"]
    E4 --> E5["LoadError + Try again"]
    E5 -->|"Try again"| E6["reload: version + 1"]
    E6 --> UR
```

**Files involved:** `src/pages/admin/CategoriesPage.jsx` (request, sorted tree, table), `src/hooks/useRequest.js`, `src/api/adminApi.js` (categories), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/components/admin/AdminParts.jsx` (DataTable, PageHeader, LoadError), `src/components/common/Badge.jsx`.
