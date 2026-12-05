# Inventory list – /admin/inventory

An admin opens the Inventory page (also reached from the dashboard's "Low stock" card). It lists active products sorted by stock, lowest first, with a coloured stock badge, a debounced search and pagination.

```mermaid
flowchart TD
    U["Admin opens /admin/inventory<br/>sidebar or Dashboard Low stock card"] --> P["InventoryPage.jsx<br/>page 1, searchInput empty"]
    S["Admin types in search box"] --> SI["setSearchInput value<br/>setPage 1"]
    PG["Admin clicks Pagination"] --> SP["setPage p"]
    SI --> P
    SP --> P
    P --> DB["useDebounce searchInput, 400 ms"]
    DB --> RQ["useCallback request<br/>adminApi.products sort stock, page, search or undefined, status active"]
    RQ --> UR["useRequest request<br/>hooks/useRequest.js"]
    UR --> SK["loading true<br/>DataTable skeleton rows"]
    UR --> API["adminApi.products params<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/admin/products?sort=stock&status=active&page&search<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> IG1{"ignore set?<br/>newer search or page requested"}
    IG1 -->|Yes| DROP["answer dropped"]
    IG1 -->|No| S2["setResult data + meta"]
    S2 --> S3["DataTable: product + thumb, SKU, sold,<br/>stock Badge red at 5 or less, amber at 15 or less, else green,<br/>Adjust button"]
    S2 --> S4["Pagination meta.page, meta.pages"]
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

**Files involved:** `src/pages/admin/InventoryPage.jsx` (InventoryPage, stockColor), `src/pages/admin/DashboardPage.jsx` (Low stock link), `src/hooks/useDebounce.js`, `src/hooks/useRequest.js`, `src/api/adminApi.js` (products), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/utils/constants.js` (STOCK_LEVELS), `src/components/admin/AdminParts.jsx` (DataTable, LoadError), `src/components/common/Pagination.jsx`, `src/components/common/Badge.jsx`.
