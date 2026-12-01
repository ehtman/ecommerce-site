# Dashboard load and range change – /admin

An admin opens `/admin` (the index route of the admin panel) or picks another date range. The page asks the server for all dashboard numbers in one request and draws stat cards, two recharts charts and two tables. Only admins reach this page (AdminRoute); the server checks `protect` + `authorize('admin')` again.

```mermaid
flowchart TD
    U["Admin opens /admin<br/>routes/AppRoutes.jsx index route"] --> G{"AdminRoute<br/>routes/guards.jsx"}
    G -->|"status checking"| GS["FullPageSpinner"]
    G -->|"no user"| GL["Navigate replace /admin/login"]
    G -->|"role not admin"| GH["Navigate replace /"]
    G -->|"admin"| L["AdminLayout.jsx<br/>sidebar LINKS + Suspense fallback FullPageSpinner"]
    L --> LZ["lazy DashboardPage chunk downloads<br/>recharts only in this chunk"]
    LZ --> P["DashboardPage.jsx<br/>range state default 30d, user from selectCurrentUser"]
    RS["Admin changes Date range select<br/>DASHBOARD_RANGES 7d, 30d, 12m"] --> SR["setRange e.target.value"]
    SR --> P
    P --> RQ["useCallback request<br/>adminApi.stats range"]
    RQ --> UR["useRequest request<br/>hooks/useRequest.js useEffect, ignore = false"]
    UR --> LDQ{"stats already on screen?"}
    LDQ -->|No| SP["FullPageSpinner<br/>first load"]
    LDQ -->|Yes| KEEP["old numbers stay on screen<br/>while the new range loads"]
    UR --> API["adminApi.stats range<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/admin/dashboard/stats?range=<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> IG1{"ignore set?<br/>a newer range was picked"}
    IG1 -->|Yes| DROP["answer dropped"]
    IG1 -->|No| S2["setResult data = stats"]
    S2 --> R1["5 StatCards<br/>revenue, orders, customers + new, products, low stock"]
    R1 --> R2["Low stock card is a Link to /admin/inventory"]
    S2 --> R3{"revenueSeries empty?"}
    R3 -->|Yes| R3E["No delivered orders in this period yet."]
    R3 -->|No| R3C["LineChart revenue by date<br/>ResponsiveContainer"]
    S2 --> R4{"ordersByStatus empty?"}
    R4 -->|Yes| R4E["No orders yet."]
    R4 -->|No| R4C["PieChart donut<br/>one Cell colour per status, STATUS_COLORS"]
    S2 --> R5["DataTable Recent orders<br/>order number links to /admin/orders/:id"]
    S2 --> R6["DataTable Top products<br/>thumb image, sold, revenue"]
    OK -->|No| E1["response interceptor error<br/>toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>createSessionExpiredHandler: dispatch logout + toast"]
    E3 --> E3N["AdminRoute sees no user<br/>Navigate /admin/login"]
    E3 --> REJ["Promise.reject apiError"]
    E2 -->|No| REJ
    REJ --> IG2{"ignore set?"}
    IG2 -->|Yes| DROP
    IG2 -->|No| E4["setResult keeps old data + error message"]
    E4 --> E5["LoadError role alert<br/>components/admin/AdminParts.jsx"]
    E5 -->|"Try again"| E6["reload: version + 1"]
    E6 --> UR
```

**Files involved:** `src/routes/AppRoutes.jsx` (lazy DashboardPage, index route), `src/routes/guards.jsx` (AdminRoute), `src/layouts/AdminLayout.jsx` (sidebar, Suspense), `src/pages/admin/DashboardPage.jsx` (range select, StatCards, charts, tables), `src/hooks/useRequest.js` (loading, race guard, reload), `src/api/adminApi.js` (stats), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/api/sessionExpired.js` (createSessionExpiredHandler), `src/components/admin/AdminParts.jsx` (StatCard, DataTable, PageHeader, LoadError), `src/utils/constants.js` (DASHBOARD_RANGES), `src/utils/format.js` (formatPrice, formatDate, thumb).
