# Route guards – ProtectedRoute, AdminRoute, GuestRoute

Three wrapper routes decide who may open which page: `ProtectedRoute` for logged-in customers, `AdminRoute` for admins and `GuestRoute` for logged-out visitors. They only improve the experience. The server's `protect`/`authorize` middleware is the real protection. Branch 15 adds `/checkout`, `/order-success/:id`, `/account/orders` and `/account/orders/:id` under `ProtectedRoute`.

```mermaid
flowchart TD
    U["User navigates to a URL<br/>BrowserRouter + routes/AppRoutes.jsx"] --> M{"Which route matches?"}
    M -->|"/login, /register"| G0["GuestRoute<br/>inside MainLayout"]
    M -->|"/admin/login"| G0b["GuestRoute<br/>no MainLayout, lazy AdminLoginPage"]
    M -->|"/cart, /checkout, /order-success/:id, /account/..."| P0["ProtectedRoute<br/>inside MainLayout"]
    M -->|"/admin, /admin/..."| A0["AdminRoute<br/>lazy admin pages"]
    M -->|"/, /shop, /product/:slug, /verify-email, /forgot-password, /reset-password, any other"| PUB["No guard<br/>MainLayout + page or NotFoundPage"]

    P0 --> P1{"status is checking?"}
    P1 -->|Yes| SPN["FullPageSpinner<br/>wait for fetchMe"]
    P1 -->|No| P2{"user in store?"}
    P2 -->|No| P3["Navigate replace<br/>/login?redirect= encoded pathname + search"]
    P2 -->|Yes| P4{"user.role is customer?"}
    P4 -->|No| P5["Navigate replace /admin"]
    P4 -->|Yes| P6["Outlet<br/>CartPage, CheckoutPage, OrderSuccessPage, or AccountLayout with<br/>index to profile, ProfilePage, AddressesPage, WishlistPage, OrdersPage, OrderDetailPage"]

    A0 --> A1{"status is checking?"}
    A1 -->|Yes| SPN
    A1 -->|No| A2{"user in store?"}
    A2 -->|No| A3["Navigate replace /admin/login"]
    A2 -->|Yes| A4{"user.role is admin?"}
    A4 -->|No| A5["Navigate replace /"]
    A4 -->|Yes| A6["Outlet<br/>AdminLayout + Suspense, AdminDashboardPage or NotFoundPage"]

    G0 --> G1{"status is checking?"}
    G0b --> G1
    G1 -->|Yes| SPN
    G1 -->|No| G2{"user in store?"}
    G2 -->|No| G3["Outlet<br/>LoginPage, RegisterPage or AdminLoginPage"]
    G2 -->|Yes| G4{"user.role is admin?"}
    G4 -->|Yes| G5["Navigate replace /admin"]
    G4 -->|No| G6["safeRedirect of ?redirect<br/>utils/redirect.js<br/>keep if it starts with / and not //, else /"]
    G6 --> G7["Navigate replace to safe path"]
```

**Files involved:** `src/routes/AppRoutes.jsx` (route tree, lazy admin pages), `src/routes/guards.jsx` (ProtectedRoute, AdminRoute, GuestRoute), `src/store/slices/authSlice.js` (selectCurrentUser, selectAuthStatus), `src/utils/constants.js` (ROLES), `src/utils/redirect.js` (safeRedirect), `src/components/common/Spinner.jsx` (FullPageSpinner), `src/layouts/MainLayout.jsx`, `src/layouts/AccountLayout.jsx` (Orders tab added), `src/layouts/AdminLayout.jsx`, `src/pages/customer/CheckoutPage.jsx`, `src/pages/customer/OrderSuccessPage.jsx`, `src/pages/customer/OrdersPage.jsx`, `src/pages/customer/OrderDetailPage.jsx`.
