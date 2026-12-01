# Module 11 – Foundation + auth

The first client branch builds the **skeleton every later page sits in** (build tool, styles, API layer, store, router, layouts, shared components) and the **auth screens** that use all of it.

## What you can do after this branch

- Register, log in, log out (customer)
- Log in as admin on a separate page and see an (empty) admin dashboard
- Stay logged in after a page reload
- Verify your email from the link in Mailpit; resend the link from the yellow banner
- Reset a forgotten password
- Optional: "Continue with Google" when `VITE_GOOGLE_CLIENT_ID` is set

## Pages

| Page                          | File                                              | What it shows                                               |
| ----------------------------- | ------------------------------------------------- | ----------------------------------------------------------- |
| Home (placeholder)            | `pages/public/HomePage.jsx`                       | Hero, a CTA depending on who you are, skeleton product grid |
| Login                         | `pages/public/LoginPage.jsx`                      | Email/password form, forgot link, Google button             |
| Register                      | `pages/public/RegisterPage.jsx`                   | Name, email, password + confirmation                        |
| Verify email                  | `pages/public/EmailPages.jsx` → `VerifyEmailPage` | Spinner → ✓ or ✗                                            |
| Forgot password               | `EmailPages.jsx` → `ForgotPasswordPage`           | Email form → neutral "if an account exists…"                |
| Reset password                | `EmailPages.jsx` → `ResetPasswordPage`            | New password + confirmation                                 |
| 404                           | `pages/public/NotFoundPage.jsx`                   | "Page not found" + Go home                                  |
| Profile (placeholder)         | `pages/customer/ProfilePage.jsx`                  | Account summary, log out (with confirm)                     |
| Admin login                   | `pages/admin/AdminLoginPage.jsx` (lazy)           | Dark full-screen login                                      |
| Admin dashboard (placeholder) | `pages/admin/AdminDashboardPage.jsx` (lazy)       | Greeting, "coming in branch 17"                             |

## Routes

| URL                       | Guard          | Layout                     | Page                              |
| ------------------------- | -------------- | -------------------------- | --------------------------------- |
| `/`                       | –              | MainLayout                 | HomePage                          |
| `/verify-email?token=…`   | –              | MainLayout                 | VerifyEmailPage                   |
| `/forgot-password`        | –              | MainLayout                 | ForgotPasswordPage                |
| `/reset-password?token=…` | –              | MainLayout                 | ResetPasswordPage                 |
| `/login?redirect=…`       | GuestRoute     | MainLayout                 | LoginPage                         |
| `/register?redirect=…`    | GuestRoute     | MainLayout                 | RegisterPage                      |
| `/account`                | ProtectedRoute | MainLayout → AccountLayout | → redirects to `/account/profile` |
| `/account/profile`        | ProtectedRoute | MainLayout → AccountLayout | ProfilePage                       |
| `/admin/login`            | GuestRoute     | (none, full screen)        | AdminLoginPage                    |
| `/admin`                  | AdminRoute     | AdminLayout                | AdminDashboardPage                |
| `/admin/*` (unknown)      | AdminRoute     | AdminLayout                | NotFoundPage                      |
| anything else             | –              | MainLayout                 | NotFoundPage                      |

```mermaid
flowchart TD
  R[Routes] --> ML[MainLayout]
  R --> G2[GuestRoute] --> AL0["/admin/login"]
  R --> AR[AdminRoute] --> ADL[AdminLayout] --> AD["/admin"]
  ML --> H["/"] & V["/verify-email"] & F["/forgot-password"] & RS["/reset-password"] & NF["* (404)"]
  ML --> G[GuestRoute] --> L["/login"] & RG["/register"]
  ML --> P[ProtectedRoute] --> ACL[AccountLayout] --> PR["/account/profile"]
```

## State shape

```js
{
  auth: {
    user: null | {
      _id, name, email, role: 'customer' | 'admin',
      authProvider: 'local' | 'google', isEmailVerified, isActive, createdAt, updatedAt
    },
    token: null | string,               // also mirrored in localStorage.token
    status: 'idle' | 'checking' | 'loading',
  },
  ui: { mobileMenuOpen: boolean },
}
```

| Action                                                   | Effect                                   |
| -------------------------------------------------------- | ---------------------------------------- |
| `login / register / adminLogin / googleLogin` `.pending` | `status = 'loading'`                     |
| … `.fulfilled`                                           | save `token` + `user`, `status = 'idle'` |
| … `.rejected`                                            | `status = 'idle'`                        |
| `fetchMe.fulfilled`                                      | save `user`, `status = 'idle'`           |
| `fetchMe.rejected`                                       | clear `user` + `token`                   |
| `logout`                                                 | clear `user` + `token`                   |
| `setUser`, `setToken`                                    | replace one field                        |
| `setMobileMenu(bool)`                                    | open/close the drawer                    |

## Data flows

### Login

```mermaid
sequenceDiagram
  actor U as User
  participant LP as LoginPage
  participant Z as Zod (loginSchema)
  participant S as Redux (authSlice)
  participant AX as Axios + interceptors
  participant API as API /auth/login
  participant LS as localStorage
  U->>LP: types email + password, clicks "Log in"
  LP->>Z: validate
  alt invalid
    Z-->>LP: errors → shown under fields (no request)
  else valid
    LP->>S: dispatch(login(values))
    S->>S: status = 'loading' (button spinner)
    S->>AX: authApi.login(values)
    AX->>API: POST /api/auth/login
    alt 200
      API-->>AX: { data: { token, user } }
      AX-->>S: envelope
      S->>S: token + user saved, status = 'idle'
      S-->>LS: persistToken → localStorage.token
      S-->>LP: unwrap() → { user }
      LP->>U: toast "Welcome back, …" + navigate(redirect or /admin)
    else 401 / 400 / 429
      API-->>AX: { message, errors? }
      AX-->>S: reject { status, message, errors }
      S-->>LP: unwrap() throws
      LP->>U: field errors + toast(message)
    end
  end
```

### Register (and the verify banner)

```mermaid
sequenceDiagram
  actor U as User
  participant RP as RegisterPage
  participant S as Redux
  participant API as API
  participant M as Mailpit
  U->>RP: name, email, password, confirm
  RP->>S: dispatch(register({ name, email, password }))  (no confirmPassword)
  S->>API: POST /auth/register
  API->>M: "Verify your ShopEase email" (link to /verify-email?token=…)
  API-->>S: 201 { token, user: { isEmailVerified: false } }
  S-->>RP: logged in
  RP->>U: toast "Account created! Check your email…" → navigate(redirect or /)
  Note over U: MainLayout shows the yellow UnverifiedBanner (customer + not verified)
```

### Verify email

```mermaid
sequenceDiagram
  actor U as User
  participant M as Mailpit
  participant VP as VerifyEmailPage
  participant API as API
  participant S as Redux
  U->>M: clicks the link
  M->>VP: opens /verify-email?token=abc
  alt no token in URL
    VP->>U: ✗ "The verification link is missing its token." (no request)
  else token present
    VP->>API: POST /auth/verify-email { token }  (once, guarded by useRef)
    alt 200
      API-->>VP: { message, data: user }
      VP->>U: ✓ "Email verified successfully"
      opt the logged-in user IS the verified user
        VP->>S: setUser({ ...user, isEmailVerified: true }) → banner disappears
      end
    else 400
      API-->>VP: "Verification link is invalid or has expired"
      VP->>U: ✗ message + hint to resend
    end
  end
```

### App start with a saved token

```mermaid
sequenceDiagram
  participant LS as localStorage
  participant S as Redux
  participant APP as App.jsx
  participant G as Guards
  participant API as API
  LS-->>S: lazy initial state: token found → status 'checking'
  G->>G: status 'checking' → show spinner (don't redirect yet)
  APP->>S: dispatch(fetchMe())
  S->>API: GET /auth/me (Bearer token)
  alt valid
    API-->>S: user → status 'idle' → guards let the user in
  else 401 (expired / password changed)
    API-->>S: rejected → token + user cleared → localStorage cleared
    Note over G: guards redirect to /login; toast "Your session has ended…"
  end
```

## Files map (build order)

| Layer              | Files                                                                                                                                                                              |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scaffold + tooling | `package.json`, `vite.config.js`, `eslint.config.js`, `.prettierrc.json`, `.husky/`, `.github/workflows/ci.yml`, `index.html`, `public/favicon.svg`, `vercel.json`, `.env.example` |
| Styles             | `src/styles/index.css`                                                                                                                                                             |
| Utils              | `src/utils/constants.js`, `storage.js`, `format.js`, `validators.js`, `redirect.js`                                                                                                |
| API                | `src/api/axios.js`, `authApi.js`, `sessionExpired.js`                                                                                                                              |
| Store              | `src/store/index.js`, `slices/authSlice.js`, `slices/uiSlice.js`                                                                                                                   |
| Routing            | `src/routes/AppRoutes.jsx`, `guards.jsx`, `src/App.jsx`, `src/main.jsx`                                                                                                            |
| Components         | `src/components/common/*`, `src/components/auth/*`, `src/components/layout/*`                                                                                                      |
| Layouts            | `src/layouts/MainLayout.jsx`, `AccountLayout.jsx`, `AdminLayout.jsx`                                                                                                               |
| Pages              | `src/pages/public/*`, `src/pages/customer/ProfilePage.jsx`, `src/pages/admin/*`                                                                                                    |
| Tests              | `tests/setup.js`, `tests/msw/*`, `tests/helpers/*`, `tests/unit/*`, `tests/components/*`, `tests/pages/*`, `tests/routes/*`                                                        |

## Tests

| File                                    | Covers                                                                                                     |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `tests/unit/validators.test.js`         | every schema: valid data, each rule's message, mismatch on `confirmPassword`                               |
| `tests/unit/utils.test.js`              | `formatDate`, `applyServerErrors`, `safeRedirect`, storage (incl. blocked storage)                         |
| `tests/unit/authSlice.test.js`          | initial state, reducers, selectors, thunks against MSW, persistence, `uiSlice`                             |
| `tests/unit/axios.test.js`              | token header, body unwrapping, error shape, CORS failure, network error, 401 rules, eject, session handler |
| `tests/components/common.test.jsx`      | Button, Input, Spinner, Modal/ConfirmDialog, EmptyState, Badge, Skeleton                                   |
| `tests/components/auth.test.jsx`        | AuthCard, PasswordInput toggle, GoogleButton hidden                                                        |
| `tests/components/layout.test.jsx`      | Navbar (guest/customer/admin, logout, mobile menu), banner, Footer, layouts                                |
| `tests/pages/LoginPage.test.jsx`        | login + admin login: render, validation, success, redirect, open redirect, errors                          |
| `tests/pages/LoginPage.google.test.jsx` | Google button shown, credential sent, server/Google errors                                                 |
| `tests/pages/RegisterPage.test.jsx`     | validation, success + banner, 409 under field, redirect                                                    |
| `tests/pages/EmailPages.test.jsx`       | verify (no token, success, error, banner update, only once), forgot, reset                                 |
| `tests/pages/OtherPages.test.jsx`       | Home CTAs, Profile + logout confirm, 404, admin dashboard                                                  |
| `tests/routes/guards.test.jsx`          | every guard × visitor type, start-up with saved/expired token, 401 mid-session                             |

Run: `npm test` · coverage: `npm run test:coverage` (gate 85% lines).

## Try it (manual)

1. Start `_refserver` and `npm run dev` ([setup guide](../guides/setup-local.md)).
2. Open `/account/profile` logged out → you land on `/login?redirect=%2Faccount%2Fprofile`.
3. Register → see the yellow banner → open Mailpit (http://localhost:8025) → click the link → banner gone.
4. Reload the page: still logged in (DevTools → Application → Local Storage → `token`).
5. In DevTools, change the token value to `x` and reload → logged out with "Your session has ended".
6. Visit `/login?redirect=https://example.com` and log in → you stay on our site.
7. Log in at `/admin/login` with the seeded admin. Watch the Network tab: `AdminLoginPage-*.js` loads only now.

## Exercises

1. Add a "Remember me" checkbox: when unchecked, keep the token in `sessionStorage` instead of `localStorage`. Which files change? Which tests?
2. Show a countdown "you can resend in 60 s" after clicking "Resend email" in the banner.
3. Add a `/logout` route that logs out and redirects home. Should it be behind a guard?
4. Write a test proving the Navbar closes the account menu when you click "Logout".
5. Make `fetchMe.rejected` keep the token when the error is a **network** error (server down) but clear it on 401. Update the tests first (red), then the slice (green).
