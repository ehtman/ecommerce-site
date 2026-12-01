# Verify email – /verify-email?token=...

The link in the verification email opens this public page, which sends the token to the server once. If the verified user is the one logged in, the store is updated so the yellow banner disappears without a reload.

```mermaid
flowchart TD
    A["User opens emailed link<br/>/verify-email?token=..."] --> B["VerifyEmailPage<br/>pages/public/EmailPages.jsx<br/>token = useSearchParams get token"]
    B --> C{"token in URL?"}
    C -->|No| C1["ResultMessage error<br/>The verification link is missing its token.<br/>no request"]
    C -->|Yes| D{"called.current already true?<br/>useRef, StrictMode runs effects twice"}
    D -->|Yes| D1["skip, request already sent"]
    D -->|No| E["called.current = true<br/>result status loading, Spinner"]
    E --> F["authApi.verifyEmail token<br/>api/authApi.js"]
    F --> G["api/axios.js request interceptor<br/>Bearer token if logged in"]
    G --> H["POST /api/auth/verify-email<br/>body token<br/>Backend: see docs in backend repo"]
    H --> I{"2xx response?"}
    I -->|Yes| J["setResult success<br/>message = res.message, verifiedId = res.data._id"]
    J --> J1["ResultMessage ok + Start shopping link"]
    J --> K{"logged-in user._id is verifiedId<br/>and not user.isEmailVerified?"}
    K -->|Yes| K1["dispatch setUser user with isEmailVerified true<br/>authSlice.js, UnverifiedBanner hides"]
    K -->|No| K2["store unchanged"]
    I -->|No| X1["response interceptor toApiError"]
    X1 --> X2["setResult error, message = err.message"]
    X2 --> X3["ResultMessage error<br/>hint: log in and use Resend email in the yellow bar"]
```

**Files involved:** `src/routes/AppRoutes.jsx` (public /verify-email route), `src/pages/public/EmailPages.jsx` (VerifyEmailPage, ResultMessage), `src/api/authApi.js` (verifyEmail), `src/api/axios.js` (interceptors), `src/store/slices/authSlice.js` (setUser, selectCurrentUser), `src/components/layout/UnverifiedBanner.jsx` (hides once verified).
