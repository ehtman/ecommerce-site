# Edit product – /admin/products/:id/edit

The admin clicks the pencil of a product. The page loads the categories and the full product together, fills the form, and on "Save product" sends the changes. Stock is read-only here and is removed from the body (it changes only on the Inventory page).

```mermaid
flowchart TD
    U["Admin clicks Edit product name<br/>ProductsPage.jsx Link /admin/products/:id/edit"] --> PF["ProductFormPage.jsx<br/>useParams: id"]
    PF --> RQ["useRequest request<br/>Promise.all: adminApi.categories, adminApi.product id"]
    RQ --> AX0["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX0 --> CB["GET /api/admin/categories<br/>Backend: see docs in backend repo"]
    AX0 --> PB["GET /api/admin/products/:id<br/>Backend: see docs in backend repo"]
    CB --> LQ{"Both loaded?"}
    PB --> LQ
    LQ -->|"loading"| SP["FullPageSpinner"]
    LQ -->|"either failed"| LE["LoadError err.message + Try again<br/>reload"]
    LQ -->|"data"| FM["ProductForm key id<br/>defaultValues toFormValues product"]
    FM --> FM2["images state from product.images<br/>savedIds = saved publicIds<br/>Stock input readOnly + hint"]
    FM2 --> IMG["ImageUploader add or remove images<br/>see upload and remove image flows"]
    IMG --> UPQ{"upload running?"}
    UPQ -->|Yes| UPD["Save button disabled<br/>Uploading images..."]
    UPQ -->|No| SUB["Admin clicks Save product"]
    SUB --> HS["handleSubmit + zodResolver productSchema<br/>utils/validators.js"]
    HS --> ZV{"Valid?"}
    ZV -->|No| ZE["field errors under inputs"]
    ZV -->|Yes| OS["onSubmit values"]
    OS --> IQ{"images.length is 0?"}
    IQ -->|Yes| IE["toast.error Add at least one image<br/>return, nothing sent"]
    IQ -->|No| BD["body = values + images<br/>compareAtPrice empty string becomes null<br/>isEdit: delete body.stock"]
    BD --> API["adminApi.updateProduct product._id, body<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["PUT /api/products/:id<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success res.message"]
    S2 --> S3["navigate /admin/products"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: applyServerErrors err, setError<br/>server field errors under inputs"]
    E2 -->|No| E4
    E4 --> E5["toast.error err.message"]
```

**Files involved:** `src/pages/admin/ProductsPage.jsx` (Edit link), `src/pages/admin/ProductFormPage.jsx` (loader with Promise.all, toFormValues, ProductForm, onSubmit), `src/utils/validators.js` (productSchema), `src/components/common/ImageUploader.jsx` (images, savedIds), `src/hooks/useRequest.js`, `src/api/adminApi.js` (categories, product, updateProduct), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/utils/format.js` (applyServerErrors).
