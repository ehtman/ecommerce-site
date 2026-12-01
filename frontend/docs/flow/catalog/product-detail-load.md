# Product detail load – `/product/:slug`

When anyone opens a product page, it loads the product by its slug from `GET /api/products/:slug`, then loads related products from the same category. Open to everyone. Add to cart and wishlist buttons are disabled on this branch.

```mermaid
flowchart TD
    A["User opens /product/slug<br/>e.g. from a ProductCard"] --> B["AppRoutes.jsx<br/>Route /product/:slug renders ProductDetailPage"]
    B --> C["ProductDetailPage.jsx<br/>useParams slug, requestKey = slug plus attempt"]
    C --> LQ{"result.key equals requestKey?"}
    LQ -->|No| SK["Loading skeleton<br/>aria-busy, product-skeleton"]
    C --> EF["useEffect on slug and attempt<br/>ignore flag"]
    EF --> G1["productApi.getBySlug slug<br/>encodeURIComponent, api/productApi.js"]
    G1 --> AX["api/axios.js request interceptor<br/>Authorization Bearer token if held"]
    AX --> BE["GET /api/products/:slug<br/>Backend: see docs in backend repo"]
    BE --> OK{"2xx response?"}
    OK -->|No| E1["response interceptor<br/>toApiError status, message, errors"]
    E1 --> E2{"status 401 and token held<br/>and url not /users/password?"}
    E2 -->|Yes| E3["onUnauthorized<br/>api/sessionExpired.js<br/>logout + toast.error"]
    E2 -->|No| E4["Promise.reject apiError"]
    E3 --> E4
    E4 --> IG2{"ignore set?"}
    IG2 -->|Yes| DROP["Answer dropped"]
    IG2 -->|No| E5["setResult key, product null, error = err"]
    E5 --> NF{"error.status is 404?"}
    NF -->|Yes| NF1["EmptyState Product not found<br/>link Back to shop"]
    NF -->|No| NF2["EmptyState Could not load this product<br/>error.message + Try again"]
    NF2 --> TA["setAttempt n + 1"]
    TA --> EF
    OK -->|Yes| R1["response interceptor returns res.data<br/>product = envelope.data"]
    R1 --> IG1{"ignore set?"}
    IG1 -->|Yes| DROP
    IG1 -->|No| R2["setResult key, product, error null"]
    R2 --> PD["ProductDetails key = product._id<br/>breadcrumb, gallery, brand, RatingStars, PriceTag"]
    PD --> ST{"product.stock"}
    ST -->|"0 or less"| ST1["Out of stock<br/>no QuantitySelector"]
    ST -->|"up to LOW_STOCK"| ST2["Only N left<br/>QuantitySelector max = min of MAX_CART_QTY and stock"]
    ST -->|"more"| ST3["In stock<br/>QuantitySelector max = min of MAX_CART_QTY and stock"]
    PD --> BTN["Add to cart and wishlist buttons disabled<br/>arrive in branch 14, reviews placeholder"]
    R2 --> CQ{"product.category.slug exists?"}
    CQ -->|No| NOREL["No related request"]
    CQ -->|Yes| L2["productApi.list category slug, limit 5"]
    L2 --> BE2["GET /api/products?category and limit 5<br/>Backend: see docs in backend repo"]
    BE2 --> OK2{"2xx and not ignored?"}
    OK2 -->|Yes| RL["setRelated slug, list without this slug, first 4"]
    RL --> RL1["You may also like<br/>ProductGrid when list not empty"]
    OK2 -->|No| RL2["catch ignored<br/>section not shown"]
```

**Files involved:** `src/routes/AppRoutes.jsx` (route `/product/:slug`), `src/pages/public/ProductDetailPage.jsx` (load effect, UI states, ProductDetails, StockStatus, related products), `src/api/productApi.js` (getBySlug, list), `src/api/axios.js` (token and 401 interceptors), `src/api/sessionExpired.js` (logout + toast), `src/utils/constants.js` (LOW_STOCK, MAX_CART_QTY), `src/utils/format.js` (thumb), `src/components/common/PriceTag.jsx`, `RatingStars.jsx`, `QuantitySelector.jsx`, `Skeleton.jsx`, `EmptyState.jsx`, `Button.jsx`, `src/components/product/ProductGrid.jsx`.
