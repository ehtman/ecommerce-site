# Reviews list for moderation – /admin/reviews

An admin opens the Reviews page. All reviews, visible and hidden, are listed with rating and visibility filters and pagination.

```mermaid
flowchart TD
    U["Admin opens /admin/reviews<br/>AdminRoute + AdminLayout Suspense, lazy ReviewsPage"] --> P["ReviewsPage.jsx<br/>filters: rating, visibility empty, page 1"]
    F1["Admin picks rating or visibility"] --> CH["change name, value<br/>resets page to 1"]
    F2["Admin clicks Pagination"] --> CHP["change page, p"]
    CH --> P
    CHP --> P
    P --> RQ["useCallback request on filters<br/>adminApi.reviews rating, visibility or undefined, page"]
    RQ --> UR["useRequest request<br/>hooks/useRequest.js"]
    UR --> SK["loading true<br/>DataTable skeleton rows"]
    UR --> API["adminApi.reviews params<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/admin/reviews?rating, visibility, page<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["setResult data + meta"]
    S2 --> EM{"rows empty?"}
    EM -->|Yes| S3E["No reviews yet"]
    EM -->|No| S3["DataTable: product Link /product/slug or dash,<br/>customer, RatingStars, title + comment, date,<br/>Visible or Hidden badge, eye + bin buttons"]
    S2 --> S4["Pagination meta.page, meta.pages"]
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

**Files involved:** `src/pages/admin/ReviewsPage.jsx` (filters, change, table), `src/hooks/useRequest.js`, `src/api/adminApi.js` (reviews), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/components/admin/AdminParts.jsx` (DataTable, LoadError), `src/components/common/RatingStars.jsx`, `src/components/common/Badge.jsx`, `src/components/common/Pagination.jsx`, `src/utils/format.js` (formatDate).
