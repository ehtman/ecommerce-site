# Forgot password – /forgot-password

Anyone can ask for a reset link. The server answers the same message whether the email exists or not, and the page shows that message in place of the form.

```mermaid
flowchart TD
    A["User submits Forgot password form<br/>/forgot-password, public"] --> B["ForgotPasswordPage<br/>pages/public/EmailPages.jsx<br/>useForm + zodResolver forgotSchema"]
    B --> C{"forgotSchema valid?<br/>utils/validators.js<br/>email required and valid"}
    C -->|No| C1["Zod field error under Email<br/>no request sent"]
    C -->|Yes| D["onSubmit email"]
    D --> E["authApi.forgotPassword email<br/>api/authApi.js"]
    E --> F["api/axios.js request interceptor<br/>Bearer token if logged in"]
    F --> G["POST /api/auth/forgot-password<br/>body email<br/>Backend: see docs in backend repo"]
    G --> H{"2xx response?"}
    H -->|Yes| I["setSent res.message<br/>local useState, no Redux"]
    I --> J["ResultMessage ok with message<br/>+ Back to login link"]
    H -->|No| X1["response interceptor toApiError"]
    X1 --> X2["toast.error err.message<br/>e.g. 429 too many requests, form stays"]
```

**Files involved:** `src/routes/AppRoutes.jsx` (public /forgot-password route), `src/pages/public/EmailPages.jsx` (ForgotPasswordPage, ResultMessage), `src/utils/validators.js` (forgotSchema), `src/api/authApi.js` (forgotPassword), `src/api/axios.js` (interceptors).
