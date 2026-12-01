# Home page load – `/`

When anyone opens the home page, it loads the shared categories (Redux) and, in parallel, two product rows from `GET /api/products`: featured products and new arrivals. Open to guests and logged-in users; the hero button depends on the user's role.

```mermaid
flowchart TD
    A["User opens /"] --> B["AppRoutes.jsx<br/>Route / renders HomePage"]
    B --> C["HomePage.jsx<br/>rows state = status loading"]
    C --> CT{"user in store?"}
    CT -->|No| CT1["Hero CTA: Create an account<br/>/register"]
    CT -->|"Yes, role admin"| CT2["Hero CTA: Open admin panel<br/>/admin"]
    CT -->|"Yes, customer"| CT3["Hero CTA: Go to my account<br/>/account/profile"]
    C --> CAT["useEffect: dispatch fetchCategories<br/>see load-categories.md"]
    CAT --> CS{"categoryStatus"}
    CS -->|loading| CS1["Shop by category: 6 Skeleton tiles"]
    CS -->|"loaded with top categories"| CS2["Up to 6 tiles from topCategories<br/>Link /shop?category=slug"]
    CS -->|"idle after failure or empty list"| CS3["Category section not rendered"]
    C --> PA["useEffect on mount: Promise.all<br/>ignore flag for unmount"]
    PA --> L1["productApi.list isFeatured true, limit HOME_SECTION_LIMIT 8<br/>api/productApi.js"]
    PA --> L2["productApi.list sort newest, limit 8<br/>api/productApi.js"]
    L1 --> AX["api/axios.js request interceptor<br/>Authorization Bearer token if held"]
    L2 --> AX
    AX --> BE["GET /api/products x2<br/>Backend: see docs in backend repo"]
    BE --> SK["While loading: ProductGrid loading<br/>4 skeleton cards in Featured section"]
    BE --> OK{"Both 2xx?"}
    OK -->|Yes| R1["response interceptor returns res.data<br/>envelopes featured and newest"]
    R1 --> IG1{"ignore set by unmount?"}
    IG1 -->|Yes| DROP["Answer dropped, no state update"]
    IG1 -->|No| R2["setRows status ready<br/>featured.data, newest.data"]
    R2 --> FE{"featured empty?"}
    FE -->|Yes| FE1["EmptyState No featured products yet<br/>link Go to the shop"]
    FE -->|No| FE2["ProductGrid of featured<br/>ProductCard links /product/slug"]
    R2 --> NE{"newest has items?"}
    NE -->|Yes| NE1["New arrivals section<br/>View all link /shop?sort=newest"]
    NE -->|No| NE2["New arrivals not rendered"]
    OK -->|"No, either fails"| E1["response interceptor<br/>toApiError status, message, errors"]
    E1 --> E2{"status 401 and token held<br/>and url not /users/password?"}
    E2 -->|Yes| E3["onUnauthorized<br/>api/sessionExpired.js<br/>logout + toast.error"]
    E2 -->|No| E4["Promise.reject apiError"]
    E3 --> E4
    E4 --> IG2{"ignore set by unmount?"}
    IG2 -->|Yes| DROP
    IG2 -->|No| E5["setRows status error<br/>EmptyState Could not load products<br/>check connection and reload"]
```

**Files involved:** `src/routes/AppRoutes.jsx` (route `/`), `src/pages/public/HomePage.jsx` (hero CTA, category tiles, Promise.all product rows, UI states), `src/store/slices/categorySlice.js` (fetchCategories, selectCategories, selectCategoryStatus, topCategories), `src/api/productApi.js` (list), `src/api/axios.js` (token and 401 interceptors), `src/api/sessionExpired.js` (logout + toast), `src/utils/constants.js` (HOME_SECTION_LIMIT, ROLES), `src/components/product/ProductGrid.jsx` and `ProductCard.jsx` (grid, skeletons, cards), `src/components/common/EmptyState.jsx`, `src/components/common/Skeleton.jsx`.
