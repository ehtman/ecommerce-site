# Google login – /login (Continue with Google)

On the login page, "Continue with Google" appears only when `VITE_GOOGLE_CLIENT_ID` is set. Google gives the browser an ID token (`credential`), which the client sends to the server. The server checks it and answers with our own JWT and user.

```mermaid
flowchart TD
    A["LoginPage.jsx renders GoogleButton<br/>components/auth/GoogleButton.jsx"] --> B{"GOOGLE_CLIENT_ID set?<br/>utils/constants.js"}
    B -->|No| B1["GoogleButton returns null<br/>no button, no GoogleOAuthProvider in main.jsx"]
    B -->|Yes| C["GoogleLogin button<br/>inside GoogleOAuthProvider"]
    C --> D["User picks an account<br/>Google popup, external service"]
    D --> E{"Google sign-in OK?"}
    E -->|No| E1["onError<br/>toast.error Google sign-in failed"]
    E -->|Yes| F["onSuccess credential<br/>onCredential = LoginPage onGoogle"]
    F --> G["dispatch googleLogin credential .unwrap<br/>authSlice.js, status loading"]
    G --> H["authApi.googleLogin credential<br/>api/authApi.js"]
    H --> I["api/axios.js request interceptor<br/>no token while logged out"]
    I --> J["POST /api/auth/google<br/>body credential<br/>Backend: see docs in backend repo"]
    J --> K{"2xx response?"}
    K -->|Yes| L["googleLogin.fulfilled<br/>token + user saved, status idle"]
    L --> L1["persistToken saveToken<br/>localStorage token"]
    L1 --> M["afterLogin user<br/>toast.success Welcome back, name!"]
    M --> N{"user.role is admin?"}
    N -->|Yes| N1["navigate /admin, replace"]
    N -->|No| N2["navigate safeRedirect of ?redirect, replace"]
    K -->|No| X1["response interceptor toApiError"]
    X1 --> X2["googleLogin.rejected<br/>status idle"]
    X2 --> X3["toast.error err.message<br/>no field errors for Google"]
```

**Files involved:** `src/main.jsx` (GoogleOAuthProvider only when configured), `src/utils/constants.js` (GOOGLE_CLIENT_ID), `src/components/auth/GoogleButton.jsx` (GoogleLogin, onError toast), `src/pages/public/LoginPage.jsx` (onGoogle, afterLogin), `src/store/slices/authSlice.js` (googleLogin thunk + reducers), `src/api/authApi.js` (googleLogin), `src/api/axios.js` (interceptors), `src/store/index.js` (persistToken), `src/utils/redirect.js` (safeRedirect).
