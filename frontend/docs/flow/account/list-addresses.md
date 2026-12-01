# List addresses – /account/addresses

A logged-in customer opens My account → Addresses. The page loads their saved addresses into local state and shows loading, error, empty or list states. The server picks the owner from the token.

```mermaid
flowchart TD
    A["Customer opens /account/addresses<br/>or clicks the Addresses tab"] --> B["AppRoutes.jsx ProtectedRoute<br/>guards.jsx: logged-in customer only"]
    B --> C["AccountLayout.jsx Outlet<br/>AddressesPage.jsx"]
    C --> D["useState addresses null, loadError empty,<br/>reloadKey 0"]
    D --> SP["First render: addresses is null<br/>FullPageSpinner"]
    D --> E["useEffect on reloadKey<br/>let ignore = false"]
    E --> F["addressApi.list<br/>api/shopApi.js"]
    F --> G["api/axios.js request interceptor<br/>Authorization Bearer token"]
    G --> H["GET /api/addresses<br/>Backend: see docs in backend repo"]
    H --> J{"2xx response?"}
    J -->|Yes| K{"ignore? page left or newer run"}
    K -->|Yes| KD["Drop the answer"]
    K -->|No| L["setAddresses res.data<br/>setLoadError empty"]
    L --> M{"addresses.length is 0?"}
    M -->|Yes| N["EmptyState No saved addresses"]
    M -->|No| O["ul of address cards<br/>label, Default badge, AddressBlock,<br/>Edit, Delete, Set as default if not default"]
    N --> P{"length at least MAX_ADDRESSES 5?"}
    O --> P
    P -->|Yes| Q["Add address button hidden<br/>maximum reached note"]
    P -->|No| R["Add address button shown<br/>You can save up to 5 note"]
    J -->|No| E1["response interceptor toApiError<br/>401 with token: onUnauthorized logout + toast"]
    E1 --> E2{"ignore?"}
    E2 -->|Yes| KD
    E2 -->|No| E3["setLoadError err.message"]
    E3 --> E4["EmptyState Could not load your addresses<br/>Try again button"]
    E4 --> E5["retry: setLoadError empty, setAddresses null,<br/>reloadKey + 1"]
    E5 --> E
```

**Files involved:** `src/routes/AppRoutes.jsx` (addresses route), `src/routes/guards.jsx` (ProtectedRoute), `src/layouts/AccountLayout.jsx` (tabs), `src/pages/customer/AddressesPage.jsx` (load effect, retry, render states), `src/api/shopApi.js` (addressApi.list), `src/api/axios.js` (interceptors), `src/api/sessionExpired.js` (401 logout), `src/utils/constants.js` (MAX_ADDRESSES), `src/components/common/EmptyState.jsx` (empty and error states), `src/components/common/Spinner.jsx` (FullPageSpinner).
