# Remove product image – /admin/products/new and /admin/products/:id/edit

On the product form the admin clicks the X on an image. A fresh upload that was never saved on the product is deleted on the server at once (no orphan files); an image already saved on the product is only removed from the list, and the server cleans it up when the product is saved.

```mermaid
flowchart TD
    U["Admin clicks Remove image n<br/>ImageUploader.jsx X button"] --> RM["remove index<br/>img = images index"]
    RM --> SQ{"savedIds includes img.publicId?"}
    SQ -->|Yes| KEEP["no request<br/>server deletes it when the edited product is saved"]
    SQ -->|No| API["adminApi.deleteUpload img.publicId<br/>axios data: publicId, not awaited"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token"]
    AX --> BE["DELETE /api/uploads/image<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["nothing else to do"]
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4[".catch: ignored, no toast"]
    E2 -->|No| E4
    KEEP --> CH["onChange images without index<br/>ProductForm setImages, grid re-renders"]
    API --> CH
```

**Files involved:** `src/components/common/ImageUploader.jsx` (remove, savedIds), `src/pages/admin/ProductFormPage.jsx` (savedIds from product.images, images state), `src/api/adminApi.js` (deleteUpload), `src/api/axios.js` (token interceptor, toApiError, 401 handling).
