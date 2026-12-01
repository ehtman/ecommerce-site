# Change password – /account/profile (Change password card)

A logged-in customer with an email/password account types the current and new password. The server invalidates every old token and returns a fresh one, which the page stores. Google-only accounts see a note instead of the form.

```mermaid
flowchart TD
    A["Customer opens Profile page<br/>ProfilePage.jsx PasswordForm"] --> B{"user.authProvider is google?"}
    B -->|Yes| BG["Card: no password to change here<br/>use Forgot password on login page"]
    B -->|No| C["Customer fills current, new, confirm<br/>clicks Update password"]
    C --> D{"zodResolver changePasswordSchema valid?<br/>validators.js current required, new password policy,<br/>confirm matches new"}
    D -->|No| DE["Field errors under inputs<br/>e.g. Passwords do not match, no request"]
    D -->|Yes| E["userApi.changePassword currentPassword, newPassword<br/>api/authApi.js, confirmPassword not sent"]
    E --> F["api/axios.js request interceptor<br/>Authorization Bearer token"]
    F --> G["PUT /api/users/password<br/>Backend: see docs in backend repo"]
    G --> H{"2xx response?"}
    H -->|Yes| S1["response interceptor returns res.data<br/>data = token"]
    S1 --> S2["dispatch setToken res.data.token<br/>authSlice.js"]
    S2 --> S3["persistToken sees token change<br/>store/index.js saveToken to localStorage"]
    S3 --> S4["reset: empty all three fields"]
    S4 --> S5["toast.success res.message<br/>Password updated"]
    H -->|No| E1["response interceptor<br/>toApiError status, message, errors"]
    E1 --> E2{"url in ROUTES_WHERE_401_IS_NOT_A_LOGOUT?<br/>/users/password: yes"}
    E2 -->|"Yes, never calls onUnauthorized"| E4["Promise.reject apiError<br/>user stays logged in"]
    E4 --> E5["catch: applyServerErrors err, setError<br/>e.g. 401 Current password is incorrect,<br/>400 New password must be different"]
    E5 --> E6["toast.error err.message"]
```

**Files involved:** `src/pages/customer/ProfilePage.jsx` (PasswordForm, onSubmit), `src/utils/validators.js` (changePasswordSchema), `src/utils/constants.js` (PASSWORD_HINT), `src/api/authApi.js` (userApi.changePassword), `src/api/axios.js` (ROUTES_WHERE_401_IS_NOT_A_LOGOUT, interceptors), `src/store/slices/authSlice.js` (setToken), `src/store/index.js` (persistToken), `src/utils/format.js` (applyServerErrors).
