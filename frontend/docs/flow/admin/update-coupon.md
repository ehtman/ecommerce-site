# Edit coupon – /admin/coupons

The admin clicks the pencil of a coupon, changes the dialog form and clicks "Save coupon". Stored dates are turned into `YYYY-MM-DD` for the date inputs; the same body rules as create apply.

```mermaid
flowchart TD
    U["Admin clicks Edit code<br/>CouponsPage.jsx row action"] --> SE["setEditing c"]
    SE --> MD["Modal open, title Edit coupon"]
    MD --> CF["CouponForm coupon = c<br/>defaults from c, empty string for null numbers,<br/>startsAt and expiresAt via toDateInput"]
    CF --> TW["useWatch type<br/>Max discount only for percentage"]
    TW --> AC{"Admin action"}
    AC -->|Cancel| CX["onCancel: setEditing null<br/>nothing sent"]
    AC -->|"Save coupon"| HS["handleSubmit + zodResolver couponSchema<br/>utils/validators.js"]
    HS --> ZV{"Valid?"}
    ZV -->|No| ZE["field errors under inputs"]
    ZV -->|Yes| BD["onSubmit body = values +<br/>maxDiscount or null, usageLimit or null,<br/>expiresAt = date + T23:59:59"]
    BD --> API["adminApi.updateCoupon coupon._id, body<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["PUT /api/admin/coupons/:id<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success res.message"]
    S2 --> S3["onSaved: setEditing null, Modal closes"]
    S3 --> S4["reload: GET /api/admin/coupons again"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: applyServerErrors err, setError"]
    E2 -->|No| E4
    E4 --> E5["toast.error err.message<br/>dialog stays open"]
```

**Files involved:** `src/pages/admin/CouponsPage.jsx` (CouponForm, toDateInput, onSubmit), `src/utils/validators.js` (couponSchema), `src/components/common/Modal.jsx`, `src/api/adminApi.js` (updateCoupon), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/utils/format.js` (applyServerErrors), `src/hooks/useRequest.js` (reload).
