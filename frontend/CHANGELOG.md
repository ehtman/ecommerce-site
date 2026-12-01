# Changelog

All notable changes, one section per learning branch. Format inspired by [Keep a Changelog](https://keepachangelog.com/).

## [12] Account – branch `12-account`

### Added

- **Profile page** (`/account/profile`): account summary + log out, "Profile details" form (name, optional phone; `PUT /api/users/profile`, Navbar updates at once, "Save changes" disabled until something changed), "Change password" form (`PUT /api/users/password`; the fresh token is stored in Redux and localStorage so the user stays logged in; a wrong current password shows under the field without a logout; Google accounts see a note).
- **Addresses page** (`/account/addresses`): saved addresses (default first), add/edit in a modal, delete with confirmation, "Set as default" as an optimistic update with rollback, max-5 limit message, loading/empty/error ("Try again") states.
- **API**: `userApi.updateProfile` (authApi.js) and the new `src/api/shopApi.js` with `addressApi` (list, create, update, remove, setDefault).
- **Utils**: `PROVINCES`, `ADDRESS_LABELS`, `MAX_ADDRESSES`, `PHONE_HINT`; Zod `profileSchema`, `changePasswordSchema`, `addressSchema` (server rules and messages).
- **Components**: `Select`, `Textarea`, `Checkbox` in `common/Input.jsx`; `checkout/AddressForm.jsx` (reused by checkout in branch 15).
- **Routing/layout**: `/account/addresses` behind `ProtectedRoute`; Addresses tab in `AccountLayout`.
- **Tests**: 61 new (211 total): schemas, form fields, AddressForm, both pages, account routes; stateful MSW address mock (`tests/msw/handlers/account.js`). Coverage ~99.6% lines.
- **Docs**: module guide 12, mind map 12, concept 11 (form state and update strategies), folder READMEs.

### Changed – UI on shadcn/ui

- `Select`, `Textarea` and `Checkbox` (in `Input.jsx`) on shadcn NativeSelect, Textarea and Label; address cards and profile cards on shadcn `Card`; toasts via Sonner.

### Differences from the reference client

- `AddressBlock` is a local helper inside `AddressesPage.jsx` (the reference imports it from `components/order/OrderParts.jsx`, which arrives in branch 15).
- `AccountLayout` lists only Profile + Addresses; Orders and Wishlist tabs are added by the branches that add those routes (no tab leads to a 404).
- The Addresses page shows a load-error state with "Try again" (the reference spun forever), an accessible name on the list and per-address `aria-label`s on Edit/Delete/Set as default.
- "Set as default" is optimistic with rollback (the reference waited for the server).
- `AddressForm` sends only form fields (not `_id`, `user`, `country`, timestamps) when editing.
- The profile page keeps the branch-11 account summary and log out (the reference dropped them).

## [11] Foundation + auth – branch `main`

### Added

- **Project scaffold**: Vite 8 + React 19, `index.html`, favicon, `vercel.json` SPA rewrite, `.env.example`.
- **Tooling**: ESLint 10 flat config (react-hooks, react-refresh, jsx-a11y, prettier), Prettier (same rules as the backend), `.gitattributes` (LF), Husky + lint-staged pre-commit (lint-staged + `npm test`), GitHub Actions CI (lint, format check, coverage, build).
- **Styles**: Tailwind CSS v4 with design tokens (`primary`, `accent`, `success`, `warning`, `danger`) and shared classes (`container-page`, `card`, `input`, `label`, `link`).
- **API layer**: one shared Axios instance with a request interceptor (adds `Authorization: Bearer <token>`), a response interceptor (unwraps the body, turns errors into `{ status, message, errors }`, logs out on 401) and `authApi` / `userApi` for `/api/auth/*` and `/api/users/password`.
- **State**: Redux Toolkit store (`setupStore`) with `authSlice` (login, register, admin login, Google login, fetchMe, logout) and `uiSlice` (mobile menu); token persisted to `localStorage`.
- **Routing**: React Router 7 routes with `ProtectedRoute`, `AdminRoute`, `GuestRoute`; lazy-loaded admin pages; open-redirect-safe `?redirect=`.
- **Layouts**: `MainLayout` (Navbar, UnverifiedBanner, Footer), minimal `AccountLayout` and `AdminLayout` shells.
- **Components**: Button, Input, Spinner, Modal/ConfirmDialog, EmptyState, Badge, Skeleton; AuthCard, PasswordInput, GoogleButton (hidden without `VITE_GOOGLE_CLIENT_ID`).
- **Pages**: Login, Register, Admin login, Verify email, Forgot password, Reset password, 404, placeholder Home, placeholder Profile, placeholder Admin dashboard.
- **Tests**: 150 tests (Vitest + Testing Library + user-event + jsdom + MSW): unit tests for slices, validators, utils and the Axios interceptors; component tests; page tests for every page; guard and start-up tests. Coverage gate ≥ 85% lines (currently ~99%).
- **Docs**: README, start-here, 10 concept docs + glossary, mind maps, module guide, setup/branch-recipe/git guides, a README in every `src/` folder.

### Changed – UI on shadcn/ui

- Shared components (`Button`, `Input`, `Modal`, `Badge`, `Skeleton`, `EmptyState`, `AuthCard`, `PasswordInput`), Navbar (DropdownMenu + Sheet), layouts and pages rebuilt on **shadcn/ui** (`src/components/ui`, Radix underneath) with the same props as before. Toasts now use **Sonner** instead of react-hot-toast. The `.card/.input/.label` CSS classes are gone; `@` import alias added.

### Differences from the reference client (`_reference/shop/client`)

- `AuthCard` and `PasswordInput` moved out of `LoginPage.jsx` into `src/components/auth/` (a `.jsx` file should only export components, so Fast Refresh keeps working). `GoogleButton` extracted the same way.
- `safeRedirect()` also blocks `//evil.example` (the reference accepted any value starting with `/`).
- The store is built by `setupStore()` (fresh store per test) and `authSlice` uses a lazy initial state; token persistence moved into `utils/storage.js` + `persistToken()`.
- The 401 handler lives in `src/api/sessionExpired.js` (testable) instead of inline in `main.jsx`.
- `fetchMe` runs when `status === 'checking'` (no `eslint-disable` for hook dependencies).
- `VerifyEmailPage` only marks the logged-in user verified when the verified account **is** that user; a link without a token shows its message without an effect.
- `/account` redirects to `/account/profile`; unknown `/admin/*` URLs show the 404 page.
- `Input` links its hint/error with `aria-describedby`; `Modal` is labelled by its title.
- `recharts` is not installed yet (it arrives with the admin reports in branch 17).
- ESLint 10 is used with an npm `overrides` entry, because `eslint-plugin-jsx-a11y` still declares ESLint ≤ 9 as its peer (it uses no removed APIs).
