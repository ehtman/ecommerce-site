# Customers list – /admin/customers

An admin opens the Customers page. Customer accounts are listed with their order count and money spent; a debounced name/email search, an active/deactivated filter and pagination each trigger a new request.

```mermaid
flowchart TD
    U["Admin opens /admin/customers<br/>AdminRoute + AdminLayout Suspense, lazy CustomersPage"] --> P["CustomersPage.jsx<br/>page 1, status empty, searchInput empty"]
    F1["Admin types in search box"] --> F1S["setSearchInput value, setPage 1"]
    F2["Admin picks All, Active or Deactivated"] --> F2S["setStatus value, setPage 1"]
    F3["Admin clicks Pagination"] --> F3S["setPage p"]
    F1S --> P
    F2S --> P
    F3S --> P
    P --> DB["useDebounce searchInput, 400 ms"]
    DB --> RQ["useCallback request<br/>adminApi.customers page, search or undefined, status or undefined"]
    RQ --> UR["useRequest request<br/>hooks/useRequest.js"]
    UR --> SK["loading true<br/>DataTable skeleton rows"]
    UR --> API["adminApi.customers params<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/admin/users?search, status, page<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> IG1{"ignore set?<br/>newer search already requested"}
    IG1 -->|Yes| DROP["answer dropped"]
    IG1 -->|No| S2["setResult data + meta"]
    S2 --> S3["DataTable: name Link /admin/customers/:id,<br/>email + Unverified, orders, spent, joined, status"]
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

**Files involved:** `src/pages/admin/CustomersPage.jsx` (filters, request, table), `src/hooks/useDebounce.js`, `src/hooks/useRequest.js`, `src/api/adminApi.js` (customers), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/utils/format.js` (formatDate, formatPrice), `src/components/admin/AdminParts.jsx` (DataTable, LoadError), `src/components/common/Badge.jsx`, `src/components/common/Pagination.jsx`.
