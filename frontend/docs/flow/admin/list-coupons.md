# Coupons list – /admin/coupons

An admin opens the Coupons page. All coupons are loaded with their discount, minimum order, usage, validity and a status computed by the server (active, scheduled, expired, used-up, disabled).

```mermaid
flowchart TD
    U["Admin opens /admin/coupons<br/>AdminRoute + AdminLayout Suspense, lazy CouponsPage"] --> P["CouponsPage.jsx<br/>request = useCallback adminApi.coupons"]
    P --> UR["useRequest request<br/>hooks/useRequest.js"]
    UR --> SK["loading true<br/>DataTable skeleton rows"]
    UR --> API["adminApi.coupons<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/admin/coupons<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["setResult data = coupons"]
    S2 --> EM{"rows empty?"}
    EM -->|Yes| S3E["No coupons yet"]
    EM -->|No| S3["DataTable: code, discountText percent with max or Rs amount,<br/>min order, used count of limit, valid from - to,<br/>StatusBadge state, Edit + Delete"]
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

**Files involved:** `src/pages/admin/CouponsPage.jsx` (CouponsPage, discountText, table), `src/hooks/useRequest.js`, `src/api/adminApi.js` (coupons), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/components/admin/AdminParts.jsx` (DataTable, PageHeader, LoadError), `src/components/common/Badge.jsx` (StatusBadge), `src/utils/format.js` (formatDate, formatPrice).
