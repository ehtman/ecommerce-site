# 04 – Routing and route guards

## Client-side routing

React Router keeps the **URL** and the **screen** in sync, without asking the server for new pages.

| Piece                               | Job                                                                                     |
| ----------------------------------- | --------------------------------------------------------------------------------------- |
| `<BrowserRouter>` (main.jsx)        | Watches the browser's address bar and history                                           |
| `<Routes>` / `<Route path element>` | "For this URL, show this element"                                                       |
| `<Link to>` / `<NavLink to>`        | A link that changes the URL **without** reloading. `NavLink` also knows if it is active |
| `<Navigate to replace>`             | Redirect while rendering                                                                |
| `useNavigate()`                     | Redirect from code (after a form is sent)                                               |
| `<Outlet />`                        | "Render my matching child route here"                                                   |

## Nested routes and layout routes

<!-- prettier-ignore -->
```jsx
<Route element={<MainLayout />}>            {/* no path: a LAYOUT route */}
  <Route path="/" element={<HomePage />} />
  <Route element={<ProtectedRoute />}>      {/* no path: a GUARD route */}
    <Route path="/account" element={<AccountLayout />}>
      <Route path="profile" element={<ProfilePage />} />
    </Route>
  </Route>
</Route>
```

For `/account/profile` React Router renders a **chain**, each one showing the next through `<Outlet/>`:

```mermaid
flowchart LR
  ML[MainLayout<br/>Navbar + Footer] --> PR[ProtectedRoute<br/>logged-in customer?] --> AL[AccountLayout<br/>tabs] --> PP[ProfilePage]
```

## Route guards

A guard is a route element that decides: render `<Outlet/>` (go ahead) or `<Navigate/>` (go elsewhere).

| Guard            | Lets in                 | Sends others to                                      |
| ---------------- | ----------------------- | ---------------------------------------------------- |
| `ProtectedRoute` | logged-in **customers** | guests → `/login?redirect=<here>`, admins → `/admin` |
| `AdminRoute`     | logged-in **admins**    | guests → `/admin/login`, customers → `/`             |
| `GuestRoute`     | **logged-out** visitors | admins → `/admin`, customers → `?redirect` or `/`    |

```mermaid
flowchart TD
  S{auth.status === 'checking'?} -- yes --> SP[Show spinner<br/>wait for /auth/me]
  S -- no --> U{user?}
  U -- no --> L[Navigate to /login?redirect=…]
  U -- yes --> R{role === customer?}
  R -- no --> A[Navigate to /admin]
  R -- yes --> O[Outlet: show the page]
```

### Why the "checking" state matters

After a reload, Redux starts with the saved **token** but no **user** yet. `App.jsx` asks `GET /auth/me`. If guards redirected immediately, every logged-in user would be thrown to `/login` on every refresh. So guards show a spinner while `status === 'checking'`.

## ⚠️ Guards are UX, not security

Anything in the browser can be changed by the user (DevTools, a modified bundle). A guard only avoids showing a page that would fail. The **server** is the real gatekeeper: `protect` checks the token, `authorize('admin')` checks the role, on **every** request. The backend concept [03 – Authentication vs authorization](../../../shopease-learning/docs/concepts/03-authentication-vs-authorization.md) explains this side.

## The `?redirect=` parameter and open redirects

`ProtectedRoute` sends a guest to `/login?redirect=%2Faccount%2Fprofile`; after login we go back there. But anyone can craft a link like `/login?redirect=https://evil.example`. If we followed it blindly, a phishing site could use our real login page to send users to a fake copy. `safeRedirect()` (src/utils/redirect.js) only accepts paths that start with a single `/`.

## `replace` and the Back button

`<Navigate replace>` and `navigate(path, { replace: true })` **replace** the current history entry instead of adding one. After logging in, Back doesn't return to the login form, and redirects don't create "Back → redirect again" loops.

## Check yourself

1. What does a route without a `path` do?
2. Why do guards wait while `status === 'checking'`?
3. A customer edits the JavaScript to skip `AdminRoute`. What stops them from reading admin data?
4. Why is `//evil.example` dangerous even though it starts with `/`?

## In this repo

- `src/routes/AppRoutes.jsx`, `src/routes/guards.jsx`, `src/utils/redirect.js`
- `tests/routes/guards.test.jsx`
