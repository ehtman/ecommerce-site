# Create product – /admin/products/new

The admin clicks "Add product", fills in the five-section form (images are uploaded separately by the ImageUploader) and clicks "Save product". The client validates with Zod, requires at least one image and sends one JSON body to the server.

```mermaid
flowchart TD
    U["Admin clicks Add product<br/>ProductsPage.jsx Link /admin/products/new"] --> PF["ProductFormPage.jsx<br/>useParams: id undefined"]
    PF --> RQ["useRequest request<br/>Promise.all: adminApi.categories, null"]
    RQ --> CB["GET /api/admin/categories<br/>Backend: see docs in backend repo"]
    CB --> LQ{"Loaded?"}
    LQ -->|"loading"| SP["FullPageSpinner"]
    LQ -->|"error"| LE["LoadError + Try again<br/>reload"]
    LQ -->|"data"| FM["ProductForm key new<br/>product null, defaultValues EMPTY, images state empty"]
    FM --> IMG["ImageUploader uploads images<br/>see upload-product-image flow"]
    IMG --> UPQ{"upload running?"}
    UPQ -->|Yes| UPD["Save button disabled<br/>Uploading images..."]
    UPQ -->|No| SUB["Admin clicks Save product"]
    SUB --> HS["handleSubmit + zodResolver productSchema<br/>utils/validators.js"]
    HS --> ZV{"Valid?"}
    ZV -->|No| ZE["field errors under inputs<br/>name 3-120, description 20-5000, SKU A-Z 0-9 dash,<br/>price at least 1, compare-at greater than price, category required"]
    ZV -->|Yes| OS["onSubmit values"]
    OS --> IQ{"images.length is 0?"}
    IQ -->|Yes| IE["toast.error Add at least one image<br/>return, nothing sent"]
    IQ -->|No| BD["body = values + images<br/>compareAtPrice empty string becomes null"]
    BD --> API["adminApi.createProduct body<br/>api/adminApi.js"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["POST /api/products<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["toast.success res.message"]
    S2 --> S3["navigate /admin/products"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: applyServerErrors err, setError<br/>e.g. SKU already exists under SKU"]
    E2 -->|No| E4
    E4 --> E5["toast.error err.message"]
```

**Files involved:** `src/pages/admin/ProductsPage.jsx` (Add product link), `src/pages/admin/ProductFormPage.jsx` (ProductFormPage loader, ProductForm, onSubmit), `src/utils/validators.js` (productSchema), `src/components/common/ImageUploader.jsx` (images, onUploadingChange), `src/hooks/useRequest.js`, `src/api/adminApi.js` (categories, createProduct), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/utils/format.js` (applyServerErrors, categoryOptionLabel), `src/components/common/Input.jsx`, `src/components/common/Button.jsx`.
