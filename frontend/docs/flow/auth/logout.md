# Logout – Navbar or admin top bar Logout button

A logged-in user clicks Logout in the store Navbar (desktop menu or mobile drawer) or in the admin top bar. The client tells the server, then always forgets the token locally, even if the request fails.

```mermaid
flowchart TD
    A1["Click Logout in Navbar<br/>components/layout/Navbar.jsx handleLogout"] --> A2["setAccountOpen false<br/>dispatch setMobileMenu false"]
    A2 --> T["await dispatch logoutUser<br/>authSlice.js thunk"]
    B1["Click Logout in admin top bar<br/>layouts/AdminLayout.jsx logout"] --> T
    T --> C["authApi.logout<br/>api/authApi.js"]
    C --> D["api/axios.js request interceptor<br/>Authorization Bearer token"]
    D --> E["POST /api/auth/logout<br/>Backend: see docs in backend repo"]
    E --> F{"2xx response?"}
    F -->|Yes| H["dispatch logout<br/>user null, token null, status idle"]
    F -->|No| G{"401 with token held?"}
    G -->|Yes| G1["onUnauthorized<br/>api/sessionExpired.js<br/>dispatch logout + toast.error session has ended"]
    G -->|"No, e.g. offline"| G2["error swallowed in catch"]
    G1 --> G2
    G2 --> H
    H --> I["persistToken<br/>clearToken removes localStorage token"]
    I --> J{"Where was Logout clicked?"}
    J -->|Navbar| J1["navigate /"]
    J -->|AdminLayout| J2["navigate /admin/login"]
```

**Files involved:** `src/components/layout/Navbar.jsx` (handleLogout), `src/layouts/AdminLayout.jsx` (logout), `src/store/slices/authSlice.js` (logoutUser thunk, logout reducer), `src/api/authApi.js` (logout), `src/api/axios.js` (interceptors), `src/api/sessionExpired.js` (401 handler), `src/store/index.js` (persistToken), `src/utils/storage.js` (clearToken).
