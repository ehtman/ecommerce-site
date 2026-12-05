# Customer detail – /admin/customers/:id

An admin opens one customer from the Customers list or an order page. The page shows contact details, account badges and the customer's orders, plus the Activate/Deactivate button.

```mermaid
flowchart TD
    U["Admin clicks a customer name or View customer<br/>CustomersPage or OrderDetailPage Link"] --> P["CustomerDetailPage.jsx<br/>useParams: id"]
    P --> RQ["useCallback request<br/>adminApi.customer id"]
    RQ --> UR["useRequest request<br/>hooks/useRequest.js"]
    UR --> API["adminApi.customer id<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/admin/users/:id<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["setResult data = user, orders"]
    S2 --> R1["PageHeader user.name<br/>Deactivate red or Activate button, see toggle flow"]
    S2 --> R2["dl: email, phone or dash, joined date<br/>badges Active or Deactivated, Verified or Unverified, authProvider"]
    S2 --> R3["Orders count + DataTable<br/>order number Link /admin/orders/:id, date, total, payment, status"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> REJ["Promise.reject apiError"]
    E2 -->|No| REJ
    REJ --> E4["setResult error message"]
    E4 --> EQ{"data already loaded?"}
    EQ -->|No| E5["LoadError + Try again"]
    EQ -->|Yes| E6["old data stays on screen"]
    E5 -->|"Try again"| E7["reload: version + 1"]
    E7 --> UR
    UR --> WQ{"no data yet and no error?"}
    WQ -->|Yes| SP["FullPageSpinner"]
```

**Files involved:** `src/pages/admin/CustomerDetailPage.jsx`, `src/hooks/useRequest.js`, `src/api/adminApi.js` (customer), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/components/admin/AdminParts.jsx` (DataTable, PageHeader, LoadError), `src/components/common/Badge.jsx` (Badge, StatusBadge), `src/utils/format.js` (formatDate, formatPrice).
