# Delete address – /account/addresses (Delete confirmation)

A logged-in customer clicks "Delete" on an address card and confirms. Pessimistic: the card disappears only after the server's OK, then the list is fetched again (the server may have picked a new default).

```mermaid
flowchart TD
    A["Customer clicks Delete on a card<br/>AddressesPage.jsx"] --> B["setDeleting address"]
    B --> C["ConfirmDialog Delete address?<br/>Modal.jsx"]
    C --> D{"Back or close?"}
    D -->|Yes| DC["setDeleting null, dialog closes"]
    D -->|"No, Delete clicked"| E["remove: setBusy true<br/>Delete button shows loading"]
    E --> F["addressApi.remove deleting._id<br/>api/shopApi.js"]
    F --> G["api/axios.js request interceptor<br/>Authorization Bearer token"]
    G --> H["DELETE /api/addresses/:id<br/>Backend: see docs in backend repo"]
    H --> I{"2xx response?"}
    I -->|Yes| S1["toast.success res.message<br/>Address deleted"]
    S1 --> S2["setDeleting null, dialog closes"]
    S2 --> S3["reload: reloadKey + 1<br/>useEffect GET /api/addresses, list redrawn"]
    I -->|No| E1["response interceptor toApiError<br/>401 with token: onUnauthorized logout + toast"]
    E1 --> E2["catch: toast.error err.message<br/>dialog stays open"]
    S3 --> FN["finally: setBusy false"]
    E2 --> FN
```

**Files involved:** `src/pages/customer/AddressesPage.jsx` (deleting/busy state, remove, reload), `src/components/common/Modal.jsx` (ConfirmDialog), `src/api/shopApi.js` (addressApi.remove, addressApi.list), `src/api/axios.js` (interceptors), `src/api/sessionExpired.js` (401 logout).
