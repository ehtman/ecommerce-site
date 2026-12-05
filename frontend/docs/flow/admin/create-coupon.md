# Create coupon – /admin/coupons

The admin clicks "Add coupon", fills the dialog form and clicks "Save coupon". The "Max discount" field appears only for percentage coupons. Empty optional numbers are sent as null (no limit) and the expiry date is sent as the end of that day.

```mermaid
flowchart TD
    U["Admin clicks Add coupon<br/>CouponsPage.jsx PageHeader"] --> SE["setEditing empty object"]
    SE --> MD["Modal open, title Add coupon"]
    MD --> CF["CouponForm coupon null<br/>defaults: type percentage, minOrderAmount 0,<br/>startsAt today via toDateInput, isActive true"]
    CF --> TW["useWatch type"]
    TW --> TQ{"type is percentage?"}
    TQ -->|Yes| TP["label Percent off 1-90<br/>Max discount input shown"]
    TQ -->|No| TF["label Amount off Rs<br/>Max discount hidden"]
    TP --> AC{"Admin action"}
    TF --> AC
    AC -->|Cancel| CX["onCancel: setEditing null<br/>nothing sent"]
    AC -->|"Save coupon"| HS["handleSubmit + zodResolver couponSchema<br/>utils/validators.js"]
    HS --> ZV{"Valid?"}
    ZV -->|No| ZE["field errors<br/>code 3-20 letters or digits, value at least 1,<br/>Percentage must be 1-90, Expiry date is required,<br/>Expiry must be on or after the start date"]
    ZV -->|Yes| BD["onSubmit body = values +<br/>maxDiscount only for percentage and not empty, else null<br/>usageLimit empty becomes null<br/>expiresAt = date + T23:59:59"]
    BD --> API["adminApi.createCoupon body<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["POST /api/admin/coupons<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success res.message"]
    S2 --> S3["onSaved: setEditing null, Modal closes"]
    S3 --> S4["reload: GET /api/admin/coupons again"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: applyServerErrors err, setError<br/>e.g. 409 Coupon code already exists under Code"]
    E2 -->|No| E4
    E4 --> E5["toast.error err.message<br/>dialog stays open"]
```

**Files involved:** `src/pages/admin/CouponsPage.jsx` (CouponForm, toDateInput, onSubmit, onSaved), `src/utils/validators.js` (couponSchema), `src/components/common/Modal.jsx`, `src/components/common/Input.jsx` (Input, Select, Checkbox), `src/api/adminApi.js` (createCoupon), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/utils/format.js` (applyServerErrors), `src/hooks/useRequest.js` (reload).
