# Upload product image – /admin/products/new and /admin/products/:id/edit

On the product form the admin clicks the "Add image" tile (or drops files on it). Each file is checked in the browser, then uploaded right away as multipart/form-data, one at a time, with a progress percentage. The returned `{ url, publicId }` is added to the form's image list.

```mermaid
flowchart TD
    U1["Admin clicks Add image tile<br/>ImageUploader.jsx"] --> CL["inputRef.current.click<br/>hidden input type file, accept JPG PNG WEBP, multiple"]
    CL --> PK["Admin picks files<br/>input onChange: handleFiles e.target.files"]
    U2["Admin drops files on the tile<br/>onDrop: preventDefault, setDragOver false"] --> HF["handleFiles fileList"]
    PK --> HF
    HF --> SL["files = first max - images.length files<br/>IMAGE_UPLOAD.MAX_FILES = 5"]
    SL --> NQ{"any files left?"}
    NQ -->|No| NE["toast.error You can add at most 5 images<br/>return"]
    NQ -->|Yes| ST["setUploading 0<br/>onUploadingChange true: Save disabled"]
    ST --> LP{"next file?"}
    LP -->|Yes| TQ{"type in IMAGE_UPLOAD.TYPES?"}
    TQ -->|No| TE["toast.error name: only JPG, PNG, WEBP allowed<br/>continue"]
    TE --> LP
    TQ -->|Yes| SZ{"size over 2 MB?"}
    SZ -->|Yes| SE["toast.error name: each image must be 2 MB or less<br/>continue"]
    SE --> LP
    SZ -->|No| API["adminApi.uploadImage file, folder products, setUploading<br/>FormData field image, timeout 60000 ms"]
    API --> AX["axios instance api/axios.js<br/>request interceptor adds Bearer token<br/>multipart Content-Type set by axios"]
    AX --> PRG["onUploadProgress<br/>setUploading percent, tile shows Spinner + %"]
    AX --> BE["POST /api/uploads/image?folder=products<br/>Backend: see docs in backend repo"]
    BE --> OK{"Success?"}
    OK -->|Yes| S1["response interceptor returns res.data envelope"]
    S1 --> S2["current = current + res.data url, publicId"]
    S2 --> S3["onChange current<br/>ProductForm setImages, thumbnail shown, first = Main"]
    S3 --> LP
    OK -->|No| E1["toApiError: status, message, errors"]
    E1 --> E2{"401 and had token?"}
    E2 -->|Yes| E3["onUnauthorized<br/>dispatch logout + toast, AdminRoute to /admin/login"]
    E3 --> E4["catch: toast.error err.message<br/>loop goes on with the next file"]
    E2 -->|No| E4
    E4 --> LP
    LP -->|No| DN["setUploading null<br/>onUploadingChange false: Save enabled"]
    DN --> RS["inputRef.current.value reset<br/>same file can be picked again"]
```

**Files involved:** `src/components/common/ImageUploader.jsx` (handleFiles, drag and drop, progress tile), `src/pages/admin/ProductFormPage.jsx` (images state, setUploading, Save disabled), `src/api/adminApi.js` (uploadImage, FormData, UPLOAD_TIMEOUT_MS, onUploadProgress), `src/api/axios.js` (token interceptor, toApiError, 401 handling), `src/utils/constants.js` (IMAGE_UPLOAD), `src/utils/format.js` (thumb), `src/components/common/Spinner.jsx`.
