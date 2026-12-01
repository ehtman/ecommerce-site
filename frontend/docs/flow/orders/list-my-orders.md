# My orders list – /account/orders

A logged-in customer opens the Orders tab of the account area (or "My orders" in the Navbar). The status filter and page number live in the URL query string, and the list is fetched again whenever they change.

```mermaid
flowchart TD
    U["Customer opens /account/orders<br/>AccountLayout Orders tab or Navbar My orders"] --> PR["ProtectedRoute<br/>routes/guards.jsx"]
    PR --> LAY["AccountLayout<br/>layouts/AccountLayout.jsx"]
    LAY --> OP["OrdersPage<br/>pages/customer/OrdersPage.jsx"]
    OP --> QS["useSearchParams<br/>read status and page"]
    QS --> V1{"status in ORDER_STATUSES?"}
    V1 -->|No| V2["status = empty, all statuses"]
    V1 -->|Yes| V3["status kept"]
    V2 --> PG["page = max 1, Number page or 1"]
    V3 --> PG
    PG --> KEY{"loadedKey equals status and page key?"}
    KEY -->|No| SK["loading derived true<br/>3 Skeleton rows"]
    SK --> EF["useEffect on status, page<br/>ignore flag for stale answers"]
    EF --> API["orderApi.myOrders page, status or undefined<br/>api/shopApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/orders/my<br/>query page, status<br/>Backend: see docs in backend repo"]
    BE --> IG{"ignore set by a newer request?"}
    IG -->|Yes| DROP["answer discarded"]
    IG -->|No| OK{"Success?"}
    OK -->|Yes| S1["setResult orders = res.data, meta = res.meta<br/>setLoadedKey"]
    OK -->|No| E0{"401 and had token?"}
    E0 -->|Yes| SEH["onUnauthorized<br/>createSessionExpiredHandler main.jsx"]
    E0 -->|No| E1
    SEH --> E1["toast.error err.message<br/>setResult empty orders, meta page 1 pages 1"]
    S1 --> KEY
    E1 --> KEY
    KEY -->|Yes| EM{"orders empty?"}
    EM -->|Yes| ES["EmptyState<br/>No status orders or No orders yet, Start shopping link"]
    EM -->|No| LI["Order cards: orderNumber, formatDate, item count, paymentMethod,<br/>formatPrice totalPrice, StatusBadge, link /account/orders/:id"]
    ES --> PAG["Pagination meta.page, meta.pages"]
    LI --> PAG
    PAG --> CH{"User action?"}
    CH -->|"select status"| CS["changeStatus: setSearchParams status only<br/>back to page 1"]
    CH -->|"click page"| CPG["changePage: setSearchParams status + page"]
    CS --> QS
    CPG --> QS
```

**Files involved:** `src/pages/customer/OrdersPage.jsx` (URL state, fetch, list), `src/api/shopApi.js` (orderApi.myOrders), `src/api/axios.js` (token interceptor, 401 handling), `src/utils/constants.js` (ORDER_STATUSES), `src/utils/format.js` (formatDate, formatPrice), `src/components/common/Badge.jsx` (StatusBadge), `src/components/common/Pagination.jsx`, `src/components/common/EmptyState.jsx`, `src/components/common/Skeleton.jsx`, `src/layouts/AccountLayout.jsx` (Orders tab), `src/components/layout/Navbar.jsx` (My orders link), `src/routes/AppRoutes.jsx` (/account/orders).
