# Products list, search and filters – /admin/products

An admin opens the Products page to see every product, active and inactive. Search (name or SKU, debounced), a category filter, a status filter and pagination each trigger a new list request. The category dropdown is loaded once.

```mermaid
flowchart TD
    U["Admin opens /admin/products<br/>AdminRoute + AdminLayout Suspense, lazy ProductsPage"] --> P["ProductsPage.jsx<br/>filters state: search, category, status, page 1"]
    P --> CE["useEffect once<br/>adminApi.categories"]
    CE --> CB["GET /api/admin/categories<br/>Backend: see docs in backend repo"]
    CB --> CQ{"Success?"}
    CQ -->|Yes| CS["setCategories res.data<br/>options via categoryOptionLabel"]
    CQ -->|No| CN["catch: ignored, dropdown stays empty"]
    F1["Admin types in search box"] --> CH["change name, value<br/>any filter resets page to 1"]
    F2["Admin picks category or status"] --> CH
    F3["Admin clicks Pagination"] --> CHP["change page, p"]
    CH --> P
    CHP --> P
    P --> DB["useDebounce filters.search, 400 ms"]
    DB --> RQ["useCallback request<br/>adminApi.products search, category, status, page<br/>empty values sent as undefined"]
    RQ --> UR["useRequest request<br/>hooks/useRequest.js"]
    UR --> SK["loading true<br/>DataTable shows 5 skeleton rows"]
    UR --> API["adminApi.products params<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/admin/products?search, category, status, page<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> IG1{"ignore set?<br/>newer filters already requested"}
    IG1 -->|Yes| DROP["answer dropped"]
    IG1 -->|No| S2["setResult data + meta"]
    S2 --> EM{"rows empty?"}
    EM -->|Yes| S3E["No products found"]
    EM -->|No| S3["DataTable rows<br/>image, name + Featured badge, SKU, category, price,<br/>stock red at STOCK_LEVELS.LOW or less, status, Edit + Delete"]
    S2 --> PG["Pagination meta.page, meta.pages"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> REJ["Promise.reject apiError"]
    E2 -->|No| REJ
    REJ --> IG2{"ignore set?"}
    IG2 -->|Yes| DROP
    IG2 -->|No| E4["setResult error message"]
    E4 --> E5["LoadError + Try again"]
    E5 -->|"Try again"| E6["reload: version + 1"]
    E6 --> UR
```

**Files involved:** `src/pages/admin/ProductsPage.jsx` (filters, change, table), `src/hooks/useDebounce.js` (400 ms search delay), `src/hooks/useRequest.js` (load, race guard, reload), `src/api/adminApi.js` (products, categories), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/components/admin/AdminParts.jsx` (DataTable, PageHeader, LoadError), `src/components/common/Pagination.jsx`, `src/components/common/Badge.jsx`, `src/utils/format.js` (categoryOptionLabel, formatPrice, thumb), `src/utils/constants.js` (STOCK_LEVELS).
