# Set default address – /account/addresses (Set as default)

A logged-in customer clicks "Set as default" on a non-default address card. Optimistic: the screen changes first, then the server's full sorted list replaces it, or the old list is restored on failure.

```mermaid
flowchart TD
    A["Customer clicks Set as default<br/>AddressesPage.jsx, shown only when not isDefault"] --> B["makeDefault id<br/>previous = addresses"]
    B --> C["setAddresses map: isDefault only for id<br/>Default badge moves at once"]
    C --> D["addressApi.setDefault id<br/>api/shopApi.js"]
    D --> E["api/axios.js request interceptor<br/>Authorization Bearer token"]
    E --> F["PATCH /api/addresses/:id/default<br/>Backend: see docs in backend repo"]
    F --> G{"2xx response?"}
    G -->|Yes| S1["setAddresses res.data<br/>the whole server-sorted list"]
    S1 --> S2["toast.success res.message<br/>Default address updated"]
    G -->|No| E1["response interceptor toApiError<br/>401 with token: onUnauthorized logout + toast"]
    E1 --> E2["catch: setAddresses previous<br/>rollback"]
    E2 --> E3["toast.error err.message"]
```

**Files involved:** `src/pages/customer/AddressesPage.jsx` (makeDefault optimistic update + rollback), `src/api/shopApi.js` (addressApi.setDefault), `src/api/axios.js` (interceptors), `src/api/sessionExpired.js` (401 logout).
