# Mind map – 11 Foundation + auth

Following [00 – How to think (frontend)](00-how-to-think-frontend.md).

```mermaid
mindmap
  root((11 Foundation + auth))
    Journeys
      Guest registers → logged in → verify banner
      Customer logs in → back to where they were
      Admin logs in → /admin
      Forgot → email → reset → login
      Reload keeps me logged in
      Token dies → clean logout + message
    API
      /auth/register login admin/login google
      /auth/me logout
      /auth/verify-email resend-verification
      /auth/forgot-password reset-password
      /users/password later
    Routes
      Public: / verify forgot reset 404
      GuestRoute: login register admin/login
      ProtectedRoute: /account/profile
      AdminRoute: /admin
    State
      auth: user token status
      ui: mobileMenuOpen
      token in localStorage
    Foundation
      Vite + Tailwind tokens
      Axios instance + interceptors
      store + slices
      layouts + common components
    Tests
      MSW mock API with CORS
      pages, guards, slices, interceptors
```

## 1. Users and journeys

| Actor    | Can                                            | Must never                                      |
| -------- | ---------------------------------------------- | ----------------------------------------------- |
| Guest    | register, log in, reset password, verify email | see account or admin pages                      |
| Customer | see own account, log out, resend verification  | open the admin panel                            |
| Admin    | log in on `/admin/login`, see the dashboard    | be shown customer-only pages (sent to `/admin`) |

Key journey: _guest opens `/account/profile` → sent to `/login?redirect=…` → logs in → lands on `/account/profile`._

## 2. API contract (from `shopease-learning` main)

| Method + path                    | Body                         | `data` on success          | Typical errors                               |
| -------------------------------- | ---------------------------- | -------------------------- | -------------------------------------------- |
| POST `/auth/register`            | name, email, password        | `{ token, user }` (201)    | 400 fields, 409 email taken, 429             |
| POST `/auth/login`               | email, password              | `{ token, user }`          | 400, 401 invalid, 429                        |
| POST `/auth/admin/login`         | email, password              | `{ token, user }`          | 401, 403 not admin, 429                      |
| POST `/auth/google`              | credential                   | `{ token, user }`          | 400, 401                                     |
| GET `/auth/me`                   | – (Bearer)                   | user                       | 401                                          |
| POST `/auth/logout`              | – (Bearer)                   | null                       | 401                                          |
| POST `/auth/verify-email`        | token                        | user                       | 400 invalid/expired                          |
| POST `/auth/resend-verification` | – (Bearer)                   | null                       | 401, 429                                     |
| POST `/auth/forgot-password`     | email                        | null (same message always) | 400, 429                                     |
| POST `/auth/reset-password`      | token, password              | null                       | 400                                          |
| PUT `/users/password`            | currentPassword, newPassword | `{ token }`                | 401 wrong current password (UI in branch 12) |

## 3. Rules the UI must respect

- R1: The token is sent as `Authorization: Bearer <token>` on every request.
- R2: A 401 **while logged in** ends the session (except change-password).
- R3: On reload, don't decide anything until `/auth/me` answered (`status: 'checking'`).
- R4: `?redirect` must stay on our site (open-redirect protection).
- R5: A verify token is single-use → send it once, even under StrictMode.
- R6: Forms validate with the same rules and messages as the server.

## 4. State decisions

| Data                                    | Where                  | Why                                         |
| --------------------------------------- | ---------------------- | ------------------------------------------- |
| user, token, status                     | Redux `auth`           | Navbar, guards, banner, pages all need it   |
| token (copy)                            | localStorage           | survive reloads                             |
| mobile menu open                        | Redux `ui`             | burger button and links in different places |
| account dropdown open, password visible | `useState`             | one component only                          |
| verify/reset token, redirect            | URL search params      | they come from emails / guards              |
| verify result, "reset link sent"        | `useState` in the page | nobody else cares                           |

## 5. Error cases → what the user sees

| Case                          | UI                                       |
| ----------------------------- | ---------------------------------------- |
| empty/invalid fields          | messages under fields, no request        |
| wrong password (401)          | toast "Invalid email or password"        |
| email taken (409)             | message under Email + toast              |
| customer on admin login (403) | toast "Admin access only"-style message  |
| rate limited (429)            | toast                                    |
| server down / CORS            | toast "Network error"                    |
| token expired mid-session     | logout + toast "Your session has ended…" |

## 6. Tests (what proves it)

See [the module guide](../modules/11-foundation-auth.md#tests) and `tests/`. 150 tests, ~99% line coverage.
