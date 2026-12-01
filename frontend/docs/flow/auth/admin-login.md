# Admin login – /admin/login

The separate, lazy-loaded admin login page. It calls the admin-only endpoint, which rejects customers. On success the admin goes to `/admin`.

```mermaid
flowchart TD
    A["User opens /admin/login<br/>AppRoutes.jsx behind GuestRoute"] --> A1["lazy import AdminLoginPage<br/>Suspense FullPageSpinner in App.jsx"]
    A1 --> B["User submits ShopEase Admin form<br/>AdminLoginPage.jsx useForm + zodResolver loginSchema"]
    B --> C{"loginSchema valid?<br/>utils/validators.js<br/>email valid, password present"}
    C -->|No| C1["Zod field errors under inputs<br/>no request sent"]
    C -->|Yes| D["onSubmit email, password"]
    D --> E["dispatch adminLogin thunk .unwrap<br/>authSlice.js, status loading"]
    E --> F["authApi.adminLogin body<br/>api/authApi.js"]
    F --> G["api/axios.js request interceptor<br/>no token while logged out"]
    G --> H["POST /api/auth/admin/login<br/>Backend: see docs in backend repo"]
    H --> I{"2xx response?"}
    I -->|Yes| J["adminLogin.fulfilled<br/>token + user saved, status idle"]
    J --> K["persistToken saveToken<br/>localStorage token"]
    K --> L["navigate /admin, replace<br/>AdminRoute lets the admin in"]
    I -->|No| X1["response interceptor toApiError<br/>no logout: no token was held"]
    X1 --> X2["adminLogin.rejected<br/>status idle"]
    X2 --> X3["applyServerErrors err, setError<br/>utils/format.js"]
    X3 --> X4["toast.error err.message<br/>e.g. 401 wrong password, 403 not an admin, 429 rate limit"]
```

**Files involved:** `src/routes/AppRoutes.jsx` (lazy AdminLoginPage behind GuestRoute), `src/App.jsx` (Suspense), `src/pages/admin/AdminLoginPage.jsx` (form, onSubmit), `src/utils/validators.js` (loginSchema), `src/store/slices/authSlice.js` (adminLogin thunk + reducers), `src/api/authApi.js` (adminLogin), `src/api/axios.js` (interceptors), `src/store/index.js` (persistToken), `src/utils/format.js` (applyServerErrors), `src/routes/guards.jsx` (GuestRoute, AdminRoute).
