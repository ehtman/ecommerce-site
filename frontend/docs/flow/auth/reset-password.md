# Reset password – /reset-password?token=...

The link in the reset email opens this public page. The user chooses a new password, which is sent with the token from the URL. On success the user goes to `/login` to log in with the new password.

```mermaid
flowchart TD
    A["User opens emailed link<br/>/reset-password?token=..."] --> B["ResetPasswordPage<br/>pages/public/EmailPages.jsx<br/>token = useSearchParams get token"]
    B --> C{"token in URL?"}
    C -->|No| C1["This reset link is invalid.<br/>Request a new one link to /forgot-password"]
    C -->|Yes| D["User submits Choose a new password form<br/>useForm + zodResolver resetSchema"]
    D --> E{"resetSchema valid?<br/>utils/validators.js<br/>password 8-64 with letter and digit, passwords match"}
    E -->|No| E1["Zod field errors under inputs<br/>no request sent"]
    E -->|Yes| F["onSubmit password<br/>confirmPassword is not sent"]
    F --> G["authApi.resetPassword token, password<br/>api/authApi.js"]
    G --> H["api/axios.js request interceptor<br/>Bearer token if logged in"]
    H --> I["POST /api/auth/reset-password<br/>body token, password<br/>Backend: see docs in backend repo"]
    I --> J{"2xx response?"}
    J -->|Yes| K["toast.success res.message"]
    K --> L["navigate /login, replace"]
    J -->|No| X1["response interceptor toApiError"]
    X1 --> X2["applyServerErrors err, setError<br/>utils/format.js, e.g. password policy error"]
    X2 --> X3["toast.error err.message<br/>e.g. Reset link is invalid or has expired"]
```

**Files involved:** `src/routes/AppRoutes.jsx` (public /reset-password route), `src/pages/public/EmailPages.jsx` (ResetPasswordPage), `src/utils/validators.js` (resetSchema), `src/api/authApi.js` (resetPassword), `src/api/axios.js` (interceptors), `src/utils/format.js` (applyServerErrors).
