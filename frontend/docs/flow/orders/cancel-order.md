# Cancel order – /account/orders/:id

On the order detail page, a customer whose order is still pending or confirmed clicks "Cancel order", optionally types a reason and confirms. The server checks the same rule again.

```mermaid
flowchart TD
    U["Customer clicks Cancel order<br/>shown only if status is pending or confirmed"] --> M1["setConfirmCancel true<br/>Modal Cancel this order?"]
    M1 --> RS["Textarea Reason optional<br/>maxLength CANCEL_REASON_MAX 200, setReason"]
    RS --> CH{"Which button?"}
    CH -->|"Keep order or close"| KC["setConfirmCancel false<br/>nothing sent"]
    CH -->|"Cancel order"| CA["cancel<br/>OrderDetailPage.jsx"]
    CA --> B1["setBusy true"]
    B1 --> API["orderApi.cancel id, reason trimmed or undefined<br/>api/shopApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["PATCH /api/orders/:id/cancel<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["setOrder merge previous order with res.data<br/>status cancelled + new history entry"]
    S1 --> S2["toast.success res.message"]
    S2 --> S3["setConfirmCancel false<br/>Cancel button hidden, timeline updated"]
    OK -->|No| E0{"401 and had token?"}
    E0 -->|Yes| SEH["onUnauthorized<br/>createSessionExpiredHandler main.jsx"]
    E0 -->|No| E1
    SEH --> E1["toast.error err.message<br/>e.g. 400 shipped orders can no longer be cancelled"]
    S3 --> FIN["finally: setBusy false"]
    E1 --> FIN
```

**Files involved:** `src/pages/customer/OrderDetailPage.jsx` (cancel, confirm Modal), `src/api/shopApi.js` (orderApi.cancel), `src/api/axios.js` (token interceptor, 401 handling), `src/utils/constants.js` (CUSTOMER_CANCELLABLE, CANCEL_REASON_MAX), `src/components/common/Modal.jsx`, `src/components/common/Input.jsx` (Textarea).
