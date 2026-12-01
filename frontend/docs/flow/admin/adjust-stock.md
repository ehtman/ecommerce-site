# Adjust stock – /admin/inventory

The admin clicks "Adjust" on a product. A dialog loads the product's stock history, then lets the admin add or subtract ("adjust") or set an exact amount ("set") with a required reason. The server records every change in the product's stock history.

```mermaid
flowchart TD
    U["Admin clicks Adjust stock of name<br/>InventoryPage.jsx row action"] --> SA["setAdjusting p"]
    SA --> MD["StockAdjustModal product = p<br/>Modal title Stock: name, current stock"]
    MD --> HR["useRequest request<br/>adminApi.product product._id"]
    HR --> AXH["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AXH --> HB["GET /api/admin/products/:id<br/>Backend: see docs in backend repo"]
    HB --> HQ{"Success?"}
    HQ -->|Yes| HS["history = stockHistory copy reversed<br/>Recent changes list: +change or -change, reason, date"]
    HQ -->|No| HN["no history list shown<br/>form still works"]
    MD --> FM["useForm + zodResolver stockSchema<br/>defaults mode adjust, value empty, reason empty"]
    FM --> MW["useWatch mode<br/>label Change or New stock"]
    MW --> AC{"Admin action"}
    AC -->|Cancel| CX["onClose: setAdjusting null"]
    AC -->|Save| HSUB["handleSubmit<br/>utils/validators.js stockSchema"]
    HSUB --> ZV{"Valid?"}
    ZV -->|No| ZE["field errors<br/>whole number, reason 3-100,<br/>set: New stock cannot be negative,<br/>adjust: A change of 0 does nothing"]
    ZV -->|Yes| API["adminApi.updateStock product._id, mode, value, reason<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["PATCH /api/products/:id/stock<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success Stock is now res.data.stock"]
    S2 --> S3["onSaved: setAdjusting null, dialog closes"]
    S3 --> S4["reload: list request again"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: toast.error first field error message or err.message<br/>e.g. Stock cannot go below 0"]
    E2 -->|No| E4
```

**Files involved:** `src/pages/admin/InventoryPage.jsx` (StockAdjustModal, onSaved), `src/utils/validators.js` (stockSchema), `src/hooks/useRequest.js` (history load, reload), `src/api/adminApi.js` (product, updateStock), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/components/common/Modal.jsx`, `src/components/common/Input.jsx` (Input, Select), `src/utils/format.js` (formatDate).
