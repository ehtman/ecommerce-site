# Browse products: search, filter, sort and paginate – `/shop`

The shop page keeps every filter in the URL query string. Typing a search, picking a filter, changing the sort or clicking a page only changes the URL with `setParam`; an effect then reloads `GET /api/products` for the new query. Open to everyone.

```mermaid
flowchart TD
    A["User opens /shop or /shop?query"] --> B["AppRoutes.jsx<br/>Route /shop renders ShopPage"]
    B --> C["ShopPage.jsx<br/>useSearchParams, query = params.toString"]
    C --> CAT["useEffect: dispatch fetchCategories<br/>see load-categories.md"]
    C --> BR["useEffect: productApi.brands<br/>GET /api/products/brands"]
    BR --> BRQ{"brands loaded?"}
    BRQ -->|Yes| BR1["setBrands res.data<br/>FilterSidebar shows Brand select"]
    BRQ -->|No| BR2["catch ignored<br/>brand filter stays hidden"]

    subgraph Actions["User changes the URL"]
        S1["Types in search box<br/>setSearch draft"] --> S2["useDebouncedParam<br/>hooks/useDebounce.js<br/>SEARCH_DEBOUNCE_MS 400"]
        S2 --> S3{"debounced equals draft<br/>and differs from URL value?"}
        S3 -->|No| S4["Keep waiting, no URL write"]
        S3 -->|Yes| SP["setParam keyword, value"]
        F1["FilterSidebar.jsx<br/>category button, rating radio,<br/>brand select, In stock only"] --> SP
        F2["FilterSidebar.jsx price Min or Max<br/>useDebouncedParam 400 ms"] --> SP
        SO["Sort select<br/>SORT_OPTIONS, default newest"] --> SP
        PG["Pagination.jsx button<br/>onChange n"] --> GP["goToPage: setParam page, n<br/>then scroll to results"]
        CL["Clear filters or Clear all filters"] --> CL1["clearFilters: setParams empty object<br/>no query string"]
    end

    GP --> SP
    SP --> SPV{"value empty?"}
    SPV -->|Yes| SPD["next.delete name"]
    SPV -->|No| SPS["next.set name, value"]
    SPD --> SPP{"name is page?"}
    SPS --> SPP
    SPP -->|No| SPR["next.delete page<br/>back to page 1"]
    SPP -->|Yes| SPU["keep page"]
    SPR --> SET["setParams next<br/>new browser history entry"]
    SPU --> SET
    CL1 --> URL
    SET --> URL["URL query changes<br/>ShopPage re-renders with new query"]
    URL --> EF

    C --> EF["useEffect on query and attempt<br/>key = query plus attempt<br/>loading while result.key differs"]
    EF --> LD["Loading UI: ProductGrid 6 skeletons<br/>Loading products text"]
    EF --> FL["filters = Object.fromEntries of query<br/>productApi.list limit PRODUCTS_PER_PAGE 12 plus filters"]
    FL --> AX["api/axios.js request interceptor<br/>Authorization Bearer token if held"]
    AX --> BE["GET /api/products?keyword, category, minPrice, maxPrice,<br/>rating, brand, inStock, sort, page, limit<br/>Backend: see docs in backend repo"]
    BE --> OK{"2xx response?"}
    OK -->|Yes| R1["response interceptor returns res.data<br/>envelope data + meta"]
    R1 --> IG1{"ignore set by newer request or unmount?"}
    IG1 -->|Yes| DROP["Old answer dropped"]
    IG1 -->|No| R2["setResult key, products = res.data,<br/>meta = res.meta or EMPTY_META"]
    R2 --> EM{"products empty?"}
    EM -->|Yes| EM1["EmptyState No products found<br/>button Clear filters"]
    EM -->|No| GR["ProductGrid + count meta.total<br/>title: keyword, category name or All products"]
    GR --> PQ{"meta.pages greater than 1?"}
    PQ -->|Yes| PQ1["Pagination page, pages<br/>max 5 numbers + prev and next"]
    PQ -->|No| PQ2["Pagination renders nothing"]
    OK -->|No| E1["response interceptor<br/>toApiError status, message, errors"]
    E1 --> E2{"status 401 and token held<br/>and url not /users/password?"}
    E2 -->|Yes| E3["onUnauthorized<br/>api/sessionExpired.js<br/>logout + toast.error"]
    E2 -->|No| E4["Promise.reject apiError"]
    E3 --> E4
    E4 --> IG2{"ignore set?"}
    IG2 -->|Yes| DROP
    IG2 -->|No| E5["setResult products empty, error = err.message<br/>EmptyState Could not load products"]
    E5 --> TA["Try again button<br/>setAttempt n + 1"]
    TA --> EF

    C --> DR["Filters button on phones<br/>dispatch setFilterDrawer true, uiSlice.js"]
    DR --> DR1["Drawer dialog with the same FilterSidebar<br/>closes on backdrop, X, Escape or Show results button"]
```

**Files involved:** `src/routes/AppRoutes.jsx` (route `/shop`), `src/pages/public/ShopPage.jsx` (URL state, setParam, clearFilters, goToPage, product effect, UI states, drawer), `src/components/product/FilterSidebar.jsx` (category, price, rating, brand, in-stock filters), `src/hooks/useDebounce.js` (useDebounce, useDebouncedParam), `src/components/common/Pagination.jsx` (page buttons), `src/api/productApi.js` (list, brands), `src/api/axios.js` (token and 401 interceptors), `src/api/sessionExpired.js` (logout + toast), `src/store/slices/categorySlice.js` (fetchCategories, selectCategories), `src/store/slices/uiSlice.js` (setFilterDrawer, selectFilterDrawerOpen), `src/utils/constants.js` (PRODUCTS_PER_PAGE, SEARCH_DEBOUNCE_MS, SORT_OPTIONS, RATING_FILTERS), `src/components/product/ProductGrid.jsx`, `src/components/common/EmptyState.jsx`.
