# Edit address – /account/addresses (Edit address modal)

A logged-in customer clicks "Edit" on one of their address cards, changes fields in the shared AddressForm and saves. Pessimistic: the list is fetched again after the server confirms.

```mermaid
flowchart TD
    A["Customer clicks Edit on a card<br/>AddressesPage.jsx"] --> B["setEditing address"]
    B --> C["Modal title Edit address<br/>AddressForm address = editing"]
    C --> D["AddressForm.jsx isEdit true<br/>defaultValues toFormValues address, only form fields"]
    D --> X{"Cancel clicked?"}
    X -->|Yes| XC["onCancel: setEditing null, modal closes"]
    X -->|No| E["Click Save changes<br/>handleSubmit onSubmit"]
    E --> F{"zodResolver addressSchema valid?<br/>validators.js"}
    F -->|No| FE["Field errors under inputs<br/>no request sent"]
    F -->|Yes| G["addressApi.update address._id, values<br/>api/shopApi.js"]
    G --> H["api/axios.js request interceptor<br/>Authorization Bearer token"]
    H --> I["PUT /api/addresses/:id<br/>Backend: see docs in backend repo"]
    I --> J{"2xx response?"}
    J -->|Yes| S1["toast.success res.message<br/>Address updated"]
    S1 --> S2["onSaved res.data<br/>AddressesPage handleSaved"]
    S2 --> S3["setEditing null, modal closes<br/>reload: reloadKey + 1"]
    S3 --> S4["useEffect runs addressApi.list again<br/>GET /api/addresses, list redrawn"]
    J -->|No| E1["response interceptor toApiError<br/>401 with token: onUnauthorized logout + toast"]
    E1 --> E2["catch: applyServerErrors err, setError<br/>400 field errors under inputs"]
    E2 --> E3["toast.error err.message<br/>e.g. 404 when the address is not mine"]
```

**Files involved:** `src/pages/customer/AddressesPage.jsx` (Edit button, Modal, handleSaved, reload), `src/components/checkout/AddressForm.jsx` (toFormValues, onSubmit update branch), `src/utils/validators.js` (addressSchema), `src/api/shopApi.js` (addressApi.update, addressApi.list), `src/api/axios.js` (interceptors), `src/utils/format.js` (applyServerErrors), `src/components/common/Modal.jsx` (Modal).
