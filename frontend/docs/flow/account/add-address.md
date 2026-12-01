# Add address – /account/addresses (Add address modal)

A logged-in customer with fewer than 5 addresses clicks "Add address", fills the shared AddressForm and saves. Pessimistic: the list is fetched again after the server confirms.

```mermaid
flowchart TD
    A["Customer clicks Add address<br/>AddressesPage.jsx, shown only when under MAX_ADDRESSES"] --> B["setEditing empty object"]
    B --> C["Modal title Add address<br/>AddressForm address null"]
    C --> D["AddressForm.jsx isEdit false<br/>defaultValues EMPTY label Home, province Punjab"]
    D --> X{"Cancel clicked?"}
    X -->|Yes| XC["onCancel: setEditing null, modal closes"]
    X -->|No| E["Click Add address<br/>handleSubmit onSubmit"]
    E --> F{"zodResolver addressSchema valid?<br/>validators.js label, fullName, phone, lines,<br/>city, province, postalCode 5 digits"}
    F -->|No| FE["Field errors under inputs<br/>no request sent"]
    F -->|Yes| G["addressApi.create values<br/>api/shopApi.js"]
    G --> H["api/axios.js request interceptor<br/>Authorization Bearer token"]
    H --> I["POST /api/addresses<br/>Backend: see docs in backend repo"]
    I --> J{"2xx response?"}
    J -->|Yes| S1["toast.success res.message<br/>Address added"]
    S1 --> S2["onSaved res.data<br/>AddressesPage handleSaved"]
    S2 --> S3["setEditing null, modal closes<br/>reload: reloadKey + 1"]
    S3 --> S4["useEffect runs addressApi.list again<br/>GET /api/addresses, list redrawn"]
    J -->|No| E1["response interceptor toApiError<br/>401 with token: onUnauthorized logout + toast"]
    E1 --> E2["catch: applyServerErrors err, setError<br/>400 field errors under inputs"]
    E2 --> E3["toast.error err.message<br/>e.g. You can save at most 5 addresses"]
```

**Files involved:** `src/pages/customer/AddressesPage.jsx` (Add button, Modal, handleSaved, reload), `src/components/checkout/AddressForm.jsx` (form, onSubmit create branch), `src/utils/validators.js` (addressSchema), `src/utils/constants.js` (ADDRESS_LABELS, PROVINCES, MAX_ADDRESSES, PHONE_HINT), `src/api/shopApi.js` (addressApi.create, addressApi.list), `src/api/axios.js` (interceptors), `src/utils/format.js` (applyServerErrors), `src/components/common/Modal.jsx` (Modal).
