# Login – /login

A logged-out visitor logs in with email and password. Customers go to `?redirect` (if safe) or home. Admins who log in here are sent to `/admin`.

```mermaid
flowchart TD
    A["User submits Log in form<br/>/login behind GuestRoute"] --> B["LoginPage.jsx<br/>useForm + zodResolver loginSchema"]
    B --> B1["redirect = safeRedirect of ?redirect<br/>utils/redirect.js"]
    B1 --> C{"loginSchema valid?<br/>utils/validators.js<br/>email valid, password present"}
    C -->|No| C1["Zod field errors under inputs<br/>no request sent"]
    C -->|Yes| D["onSubmit email, password"]
    D --> E["dispatch login thunk .unwrap<br/>authSlice.js, status loading"]
    E --> F["authApi.login body<br/>api/authApi.js"]
    F --> G["api/axios.js request interceptor<br/>no token while logged out"]
    G --> H["POST /api/auth/login<br/>Backend: see docs in backend repo"]
    H --> I{"2xx response?"}
    I -->|Yes| J["login.fulfilled<br/>token + user saved, status idle"]
    J --> K["persistToken saveToken<br/>localStorage token"]
    K --> L["afterLogin user<br/>toast.success Welcome back, name!"]
    L --> M{"user.role is admin?"}
    M -->|Yes| M1["navigate /admin, replace"]
    M -->|No| M2["navigate redirect, replace"]
    I -->|No| X1["response interceptor toApiError<br/>401 here does not log out: no token was held"]
    X1 --> X2["login.rejected<br/>status idle"]
    X2 --> X3["applyServerErrors err, setError<br/>utils/format.js"]
    X3 --> X4["toast.error err.message<br/>e.g. Invalid email or password"]
```

**Files involved:** `src/pages/public/LoginPage.jsx` (form, onSubmit, afterLogin), `src/utils/validators.js` (loginSchema), `src/store/slices/authSlice.js` (login thunk + reducers), `src/api/authApi.js` (login), `src/api/axios.js` (interceptors), `src/store/index.js` (persistToken), `src/utils/storage.js` (saveToken), `src/utils/format.js` (applyServerErrors), `src/utils/redirect.js` (safeRedirect), `src/utils/constants.js` (ROLES), `src/routes/guards.jsx` (GuestRoute).
