# Orders list and filters – /admin/orders

An admin opens the Orders page to work through every order in the shop. Status tabs, a debounced search (order number or customer email), a payment-status filter, a date range and pagination each trigger a new list request. Empty filters are left out of the URL.

```mermaid
flowchart TD
    U["Admin opens /admin/orders<br/>AdminRoute + AdminLayout Suspense, lazy OrdersPage"] --> P["OrdersPage.jsx<br/>f: status, paymentStatus, from, to, search empty, page 1"]
    T1["Admin clicks a status tab<br/>All or ORDER_STATUSES, aria-pressed"] --> CH["change name, value<br/>any filter resets page to 1"]
    T2["Admin types search, picks payment status,<br/>or sets From and To dates"] --> CH
    T3["Admin clicks Pagination"] --> CHP["change page, p"]
    CH --> P
    CHP --> P
    P --> DB["useDebounce f.search, 400 ms"]
    DB --> RQ["useCallback request<br/>params status, paymentStatus, from, to, search, page<br/>delete every empty string key"]
    RQ --> UR["useRequest request<br/>hooks/useRequest.js"]
    UR --> SK["loading true<br/>DataTable skeleton rows"]
    UR --> API["adminApi.orders params<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/admin/orders?status, paymentStatus, from, to, search, page<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> IG1{"ignore set?<br/>newer filters already requested"}
    IG1 -->|Yes| DROP["answer dropped"]
    IG1 -->|No| S2["setResult data + meta"]
    S2 --> EM{"rows empty?"}
    EM -->|Yes| S3E["No orders match these filters"]
    EM -->|No| S3["DataTable: order number Link /admin/orders/:id,<br/>customer name + email, date, total,<br/>payment method + StatusBadge, status StatusBadge"]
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

**Files involved:** `src/pages/admin/OrdersPage.jsx` (filters, change, request, table), `src/hooks/useDebounce.js`, `src/hooks/useRequest.js`, `src/api/adminApi.js` (orders), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/utils/constants.js` (ORDER_STATUSES, PAYMENT_STATUSES), `src/utils/format.js` (formatDate, formatPrice), `src/components/admin/AdminParts.jsx` (DataTable, LoadError), `src/components/common/Badge.jsx` (StatusBadge), `src/components/common/Pagination.jsx`.
