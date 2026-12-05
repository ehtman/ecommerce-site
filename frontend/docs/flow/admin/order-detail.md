# Admin order detail – /admin/orders/:id

An admin opens one order from the Orders list, the Dashboard or a customer's page. The admin page reuses the normal order route (admins may open any order) and shows items, totals, the timeline, the customer, the shipping address, payment info and the "Update status" form.

```mermaid
flowchart TD
    U["Admin clicks an order number<br/>OrdersPage, DashboardPage or CustomerDetailPage Link"] --> P["OrderDetailPage.jsx<br/>useParams: id"]
    P --> RQ["useCallback request<br/>adminApi.order id"]
    RQ --> UR["useRequest request<br/>hooks/useRequest.js"]
    UR --> API["adminApi.order id<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["GET /api/orders/:id<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["setResult data = order"]
    S2 --> R1["Back link, PageHeader order number + StatusBadge"]
    R1 --> R2["OrderItems, OrderTotals with coupon code,<br/>OrderTimeline statusHistory<br/>components/order/OrderParts.jsx"]
    R1 --> R3["StatusUpdateForm key = order.status<br/>see update-order-status flow"]
    R1 --> R4["Customer card: name, email,<br/>View customer Link /admin/customers/:id if user._id"]
    R1 --> R5["Ship to AddressBlock, Payment: method label,<br/>paymentStatus, paidAt, trackingNumber, customer note"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> REJ["Promise.reject apiError"]
    E2 -->|No| REJ
    REJ --> E4["setResult error message"]
    E4 --> EQ{"order already loaded?"}
    EQ -->|No| E5["LoadError + Try again"]
    EQ -->|Yes| E6["old order stays on screen"]
    E5 -->|"Try again"| E7["reload: version + 1"]
    E7 --> UR
    UR --> WQ{"no order yet and no error?"}
    WQ -->|Yes| SP["FullPageSpinner"]
```

**Files involved:** `src/pages/admin/OrderDetailPage.jsx` (OrderDetailPage), `src/hooks/useRequest.js`, `src/api/adminApi.js` (order), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/components/order/OrderParts.jsx` (OrderItems, OrderTotals, OrderTimeline, AddressBlock), `src/components/common/Badge.jsx` (StatusBadge), `src/components/admin/AdminParts.jsx` (PageHeader, LoadError), `src/utils/format.js` (formatDate).
