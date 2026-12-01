# Load categories – shared category list (Home, Shop, FilterSidebar)

The home page and the shop page both dispatch `fetchCategories()` when they mount. The thunk's `condition` lets only the first call through, so `GET /api/categories` is sent once per visit and the list is shared from Redux. Open to everyone (guests and logged-in users).

```mermaid
flowchart TD
    A["User opens / or /shop"] --> B["HomePage.jsx or ShopPage.jsx<br/>useEffect on mount: dispatch fetchCategories"]
    B --> C["fetchCategories condition<br/>store/slices/categorySlice.js"]
    C --> D{"getState.category.status is idle?"}
    D -->|"No, loading or loaded"| SKIP["Thunk cancelled<br/>no request, no actions<br/>pages keep using state.category.list"]
    D -->|Yes| P["fetchCategories.pending<br/>status = loading"]
    P --> SK["HomePage shows 6 skeleton tiles<br/>while categoryStatus is loading"]
    P --> API1["categoryApi.list<br/>api/shopApi.js"]
    API1 --> AX["api/axios.js request interceptor<br/>Authorization Bearer token if one is held"]
    AX --> BE["GET /api/categories<br/>Backend: see docs in backend repo"]
    BE --> OK{"2xx response?"}
    OK -->|Yes| R1["response interceptor returns res.data<br/>thunk returns envelope.data = array of categories"]
    R1 --> F["fetchCategories.fulfilled<br/>list = payload, status = loaded"]
    F --> U1["selectCategories re-renders readers"]
    U1 --> U2["HomePage: topCategories list slice 0..6<br/>tiles link to /shop?category=slug"]
    U1 --> U3["FilterSidebar.jsx: topCategories + childCategories<br/>two-level category buttons"]
    U1 --> U4["ShopPage.jsx: page title and breadcrumb<br/>category matching ?category slug"]
    OK -->|No| E1["response interceptor<br/>toApiError status, message, errors"]
    E1 --> E2{"status 401 and token held<br/>and url not /users/password?"}
    E2 -->|Yes| E3["onUnauthorized<br/>api/sessionExpired.js<br/>logout + toast.error"]
    E2 -->|No| E4["Promise.reject apiError"]
    E3 --> E4
    E4 --> E5["fetchCategories.rejected<br/>status = idle, no toast<br/>next mounting page may retry"]
    E5 --> E6["HomePage hides the category section<br/>sidebar shows only All products"]
```

**Files involved:** `src/store/slices/categorySlice.js` (fetchCategories thunk with `condition`, reducers, selectCategories, topCategories, childCategories), `src/api/shopApi.js` (categoryApi.list), `src/api/axios.js` (token and 401 interceptors), `src/api/sessionExpired.js` (logout + toast), `src/store/index.js` (registers the `category` reducer), `src/pages/public/HomePage.jsx` (dispatch on mount, tiles), `src/pages/public/ShopPage.jsx` (dispatch on mount, title), `src/components/product/FilterSidebar.jsx` (category buttons).
