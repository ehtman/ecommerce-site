# Update order status – /admin/orders/:id

On the admin order page the admin picks the next status and clicks "Mark as ...". The dropdown only offers the moves allowed by `ORDER_TRANSITIONS` (the same table the server uses). Shipping needs a tracking number; cancelling asks for a reason.

```mermaid
flowchart TD
    P["OrderDetailPage.jsx<br/>StatusUpdateForm key = order.status"] --> OP["options = ORDER_TRANSITIONS order.status<br/>utils/constants.js"]
    OP --> OQ{"options empty?<br/>delivered or cancelled"}
    OQ -->|Yes| END1["text: This order is status. No further changes are possible."]
    OQ -->|No| FM["form state: status = options 0, note, trackingNumber"]
    FM --> CHS["Admin picks New status<br/>setStatus"]
    CHS --> SHQ{"status is shipped?"}
    SHQ -->|Yes| TI["Tracking number input shown<br/>typing clears trackingError"]
    SHQ -->|No| NI["Note input<br/>label Reason when cancelled"]
    TI --> NI
    NI --> SUB["Admin clicks Mark as status<br/>red danger button when cancelled"]
    SUB --> PD["submit: e.preventDefault"]
    PD --> TQ{"shipped and tracking number blank?"}
    TQ -->|Yes| TE["setTrackingError Tracking number is required to mark as shipped<br/>return, nothing sent"]
    TQ -->|No| SV["setSaving true"]
    SV --> API["adminApi.updateOrderStatus order._id<br/>status, note trimmed or undefined,<br/>trackingNumber only when shipped"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["PATCH /api/admin/orders/:id/status<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success res.message"]
    S2 --> S3["onUpdated = reload<br/>GET /api/orders/:id again"]
    S3 --> S4["new order.status changes the key<br/>form remounts with the next options, timeline updated"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: toast.error err.message<br/>e.g. Cannot change status from shipped to cancelled"]
    E2 -->|No| E4
    S3 --> FIN["finally: setSaving false"]
    E4 --> FIN
```

**Files involved:** `src/pages/admin/OrderDetailPage.jsx` (StatusUpdateForm, submit, reload), `src/utils/constants.js` (ORDER_TRANSITIONS), `src/api/adminApi.js` (updateOrderStatus, order), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/hooks/useRequest.js` (reload), `src/components/common/Input.jsx` (Input, Select), `src/components/common/Button.jsx`.
