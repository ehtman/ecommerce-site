# Sales report – /admin/reports

An admin opens the Reports page or changes the date range or grouping. The page loads the sales report for that range and shows totals, a revenue bar chart and three tables. Defaults: the last 30 days, grouped by day.

```mermaid
flowchart TD
    U["Admin opens /admin/reports<br/>AdminRoute + AdminLayout Suspense, lazy ReportsPage"] --> P["ReportsPage.jsx<br/>filters: from daysAgo 30, to today, groupBy day"]
    F1["Admin changes From, To or Group by<br/>day, week, month"] --> CH["change name, value<br/>setFilters"]
    CH --> P
    P --> RQ["useCallback request on filters<br/>adminApi.salesReport filters"]
    RQ --> UR["useRequest request<br/>hooks/useRequest.js"]
    UR --> SK["loading or no report: Skeleton h-80<br/>Export CSV disabled"]
    UR --> API["adminApi.salesReport params<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/admin/reports/sales?from, to, groupBy<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> IG1{"ignore set?<br/>newer filters already requested"}
    IG1 -->|Yes| DROP["answer dropped"]
    IG1 -->|No| S2["setResult data = report"]
    S2 --> R1["4 StatCards from report.totals<br/>revenue, orders, items sold, average order"]
    S2 --> R2{"report.rows empty?"}
    R2 -->|Yes| R2E["No sales in this period.<br/>Export CSV stays disabled"]
    R2 -->|No| R2C["BarChart revenue by period<br/>Export CSV enabled"]
    S2 --> R3["DataTables: Sales by period, Sales by category,<br/>Top products"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> REJ["Promise.reject apiError"]
    E2 -->|No| REJ
    REJ --> IG2{"ignore set?"}
    IG2 -->|Yes| DROP
    IG2 -->|No| E4["setResult error message"]
    E4 --> E5["LoadError + Try again<br/>skeleton hidden while error shows"]
    E5 -->|"Try again"| E6["reload: version + 1"]
    E6 --> UR
```

**Files involved:** `src/pages/admin/ReportsPage.jsx` (filters, daysAgo, charts, tables), `src/hooks/useRequest.js`, `src/api/adminApi.js` (salesReport), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/components/admin/AdminParts.jsx` (StatCard, DataTable, LoadError), `src/components/common/Skeleton.jsx`, `src/utils/format.js` (formatPrice).
