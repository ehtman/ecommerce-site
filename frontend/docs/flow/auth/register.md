# Register – /register

A logged-out visitor creates a customer account. On success the server returns `{ token, user }`, so the user is logged in at once and sees the verify-email banner until the email is verified.

```mermaid
flowchart TD
    A["User submits Create your account form<br/>/register behind GuestRoute"] --> B["RegisterPage.jsx<br/>useForm + zodResolver registerSchema"]
    B --> C{"registerSchema valid?<br/>utils/validators.js<br/>name 2-50, email, password 8-64 with letter and digit, passwords match"}
    C -->|No| C1["Zod field errors under inputs<br/>no request sent"]
    C -->|Yes| D["onSubmit name, email, password<br/>confirmPassword is not sent"]
    D --> E["dispatch registerUser thunk .unwrap<br/>authSlice.js register, status loading"]
    E --> F["authApi.register body<br/>api/authApi.js"]
    F --> G["api/axios.js request interceptor<br/>no token while logged out"]
    G --> H["POST /api/auth/register<br/>Backend: see docs in backend repo"]
    H --> I{"2xx response?"}
    I -->|Yes| J["register.fulfilled<br/>token + user saved, status idle"]
    J --> K["persistToken saveToken<br/>localStorage token"]
    K --> L["toast.success Account created! Check your email to verify your account.<br/>duration 5000"]
    L --> N["navigate safeRedirect of ?redirect, else /<br/>replace"]
    N --> O["UnverifiedBanner shown<br/>while user.isEmailVerified is false"]
    I -->|No| X1["response interceptor toApiError<br/>no logout: no token was held"]
    X1 --> X2["register.rejected<br/>status idle"]
    X2 --> X3["applyServerErrors err, setError<br/>utils/format.js, e.g. Email already registered under email"]
    X3 --> X4["toast.error err.message"]
```

**Files involved:** `src/pages/public/RegisterPage.jsx` (form, onSubmit), `src/utils/validators.js` (registerSchema), `src/store/slices/authSlice.js` (register thunk + reducers), `src/api/authApi.js` (register), `src/api/axios.js` (interceptors), `src/store/index.js` (persistToken), `src/utils/storage.js` (saveToken), `src/utils/format.js` (applyServerErrors), `src/utils/redirect.js` (safeRedirect), `src/components/layout/UnverifiedBanner.jsx` (verify reminder), `src/routes/guards.jsx` (GuestRoute).
