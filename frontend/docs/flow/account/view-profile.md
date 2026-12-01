# View profile – /account/profile

A logged-in customer opens My account → Profile. The page sends no request: it reads the user that is already in the Redux store (loaded at login or by `fetchMe` at app start) and draws three cards.

```mermaid
flowchart TD
    A["Customer opens /account or /account/profile<br/>or clicks the Profile tab"] --> B["AppRoutes.jsx<br/>Route element ProtectedRoute"]
    B --> C{"auth status is checking?<br/>guards.jsx ProtectedRoute"}
    C -->|Yes| SP["FullPageSpinner<br/>wait for fetchMe"]
    C -->|No| D{"user in store?"}
    D -->|No| L["Navigate to /login?redirect=current URL"]
    D -->|Yes| E{"user.role is customer?"}
    E -->|No| AD["Navigate to /admin"]
    E -->|Yes| F["AccountLayout.jsx<br/>TABS Profile + Addresses, Outlet"]
    F --> G{"path is /account index?"}
    G -->|Yes| H["Navigate to profile replace"]
    H --> I
    G -->|No| I["ProfilePage.jsx<br/>useSelector selectCurrentUser"]
    I --> J["AccountSummary<br/>email, role, email status, signs in with,<br/>member since formatDate createdAt"]
    I --> K["ProfileForm key user._id<br/>defaultValues profileValues user"]
    I --> M["PasswordForm user"]
    M --> N{"user.authProvider is google?"}
    N -->|Yes| O["Password card: no password to change,<br/>use Forgot password"]
    N -->|No| P["Change password form<br/>current, new, confirm"]
    J --> Q["Page shown, no API request"]
    K --> Q
    O --> Q
    P --> Q
```

**Files involved:** `src/routes/AppRoutes.jsx` (account routes), `src/routes/guards.jsx` (ProtectedRoute), `src/layouts/AccountLayout.jsx` (tab menu + Outlet), `src/pages/customer/ProfilePage.jsx` (AccountSummary, ProfileForm, PasswordForm), `src/store/slices/authSlice.js` (selectCurrentUser), `src/utils/format.js` (formatDate).
