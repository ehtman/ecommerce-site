# Module 12 – Account (profile, password, addresses)

Branch 12 turns the placeholder profile into real **account pages**: a customer can edit their name and phone, change their password without being logged out, and save up to five delivery addresses (one of them the default for checkout).

New idea: [11 – Form state and update strategies](../concepts/11-form-state-and-update-strategies.md) (`isDirty`/`reset`, pessimistic vs optimistic updates, rollback).

## What you can do after this branch

- Edit your name and phone (the Navbar shows the new name at once)
- Change your password and stay logged in (the fresh token is stored)
- See, add, edit and delete saved addresses (delete asks first)
- Make an address the default (instant, rolls back if the server refuses)
- See a clear message at the limit of 5 addresses

## Pages

| Page      | File                               | What it shows                                                                   |
| --------- | ---------------------------------- | ------------------------------------------------------------------------------- |
| Profile   | `pages/customer/ProfilePage.jsx`   | Account summary + log out, "Profile details" form, "Change password" form       |
| Addresses | `pages/customer/AddressesPage.jsx` | Address cards (default first), Add/Edit modal with `AddressForm`, delete dialog |

## Routes

| URL                  | Guard          | Layout                     | Page                              |
| -------------------- | -------------- | -------------------------- | --------------------------------- |
| `/account`           | ProtectedRoute | MainLayout → AccountLayout | → redirects to `/account/profile` |
| `/account/profile`   | ProtectedRoute | MainLayout → AccountLayout | ProfilePage                       |
| `/account/addresses` | ProtectedRoute | MainLayout → AccountLayout | AddressesPage (**new**)           |

`AccountLayout` tabs: **Profile**, **Addresses**. Orders (15) and Wishlist (14) are added in the branches that add their routes, so no tab ever leads to a 404.

## State shape

No new slice. The pages use what exists:

```js
auth: {
  (user, token, status);
} // setUser(updatedUser) after a profile save,
// setToken(freshToken) after a password change
// AddressesPage (useState): addresses: null | Address[], loadError, editing, deleting, busy
// Address = { _id, label: 'Home'|'Work'|'Other', fullName, phone, addressLine1, addressLine2?,
//             city, province, postalCode, country: 'Pakistan', isDefault, createdAt, updatedAt }
```

## Data flows

### Change password (the token refresh)

```mermaid
sequenceDiagram
  actor U as User
  participant PF as PasswordForm
  participant AX as Axios + interceptors
  participant API as API /users/password
  participant S as Redux auth
  participant LS as localStorage
  U->>PF: current + new + confirm, "Update password"
  PF->>PF: Zod (changePasswordSchema)
  PF->>AX: userApi.changePassword({ currentPassword, newPassword })
  AX->>API: PUT (Bearer OLD token)
  alt 200
    API-->>PF: { token: FRESH }  (old tokens are now invalid)
    PF->>S: setToken(FRESH)
    S-->>LS: persistToken → localStorage.token = FRESH
    PF->>U: fields cleared + toast "Password updated"
  else 401 wrong current password
    Note over AX: /users/password is the ONE 401 that is not a logout
    API-->>PF: errors[currentPassword]
    PF->>U: message under "Current password" (still logged in)
  end
```

### Set default address (optimistic)

```mermaid
sequenceDiagram
  actor U as User
  participant P as AddressesPage
  participant API as API
  U->>P: "Set as default" on Work
  P->>P: remember list; mark Work default NOW
  P->>API: PATCH /addresses/a2/default
  alt 200
    API-->>P: whole sorted list → setAddresses(list) + toast
  else error
    API-->>P: error → setAddresses(previous) (rollback) + toast
  end
```

### Add / edit / delete (pessimistic)

```mermaid
flowchart LR
  A[Add / Edit in modal] --> Z{Zod valid?}
  Z -- no --> E[errors under fields, no request]
  Z -- yes --> R[POST or PUT] --> OK{200/201?}
  OK -- yes --> T[toast, close modal, refetch list]
  OK -- no --> F[field errors + toast, modal stays]
  D[Delete] --> C[ConfirmDialog] --> X[DELETE] --> T2[toast, refetch list]
```

## Files map (build order)

| Layer      | Files                                                                                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API        | `src/api/authApi.js` (`userApi.updateProfile`), `src/api/shopApi.js` (**new**: `addressApi`)                                                                        |
| Utils      | `src/utils/constants.js` (`PROVINCES`, `ADDRESS_LABELS`, `MAX_ADDRESSES`, `PHONE_HINT`), `validators.js` (`profileSchema`, `changePasswordSchema`, `addressSchema`) |
| Components | `src/components/common/Input.jsx` (`Select`, `Textarea`, `Checkbox`), `src/components/checkout/AddressForm.jsx` (**new**)                                           |
| Pages      | `src/pages/customer/ProfilePage.jsx` (real), `src/pages/customer/AddressesPage.jsx` (**new**)                                                                       |
| Routing    | `src/routes/AppRoutes.jsx` (`addresses` route), `src/layouts/AccountLayout.jsx` (Addresses tab)                                                                     |
| Tests      | `tests/msw/handlers/account.js`, `tests/msw/fixtures/account.js`, 5 new test files (below)                                                                          |

## Tests

| File                                   | Covers                                                                                                                                                                                                                                 |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/unit/accountValidators.test.js` | constants mirror the server; every rule and message of the three schemas                                                                                                                                                               |
| `tests/components/account.test.jsx`    | Select/Textarea/Checkbox; AddressForm add/edit modes, validation without request, body sent, server field errors, 5-limit                                                                                                              |
| `tests/pages/ProfilePage.test.jsx`     | prefill + `isDirty`, validation, save → toast + store + Navbar, phone clear, field/network errors, password: validation, **fresh token stored and used by the next request**, 401 stays logged in, 400 same password, 429, Google note |
| `tests/pages/AddressesPage.test.jsx`   | spinner → list, empty, load error + retry, add, validation, cancel/Escape, edit, default via form, 5-limit, delete confirm/back/failure, default switching (optimistic + rollback)                                                     |
| `tests/routes/accountRoutes.test.jsx`  | guard × guest/admin/customer for `/account/addresses`, tabs, expired token on an account page                                                                                                                                          |

The mock API for addresses is **stateful**: it remembers adds/edits/deletes like the real server. Each test calls `resetAccountDb()` first. Branch-11 profile tests (`OtherPages.test.jsx`) still pass unchanged.

Run: `npm test` · coverage: `npm run test:coverage` (gate 85% lines; this branch ~99.6%).

## Try it (manual)

1. Start `_refserver` and `npm run dev` ([setup guide](../guides/setup-local.md)); log in as a customer.
2. `/account/profile`: change your name → the Navbar name changes. Clear the phone and save.
3. Change the password with a **wrong** current password → message under the field, still logged in.
4. Change it correctly → DevTools → Application → Local Storage: `token` has a new value. Reload: still logged in.
5. `/account/addresses`: add 5 addresses → "Add address" disappears. Set another one as default; delete the default.
6. DevTools → Network → "Offline", then click "Set as default": the badge moves, then jumps back with "Network error".

## Exercises

1. Show a "You have unsaved changes" note when `isDirty` is true on the profile form.
2. Make delete optimistic too. Write the rollback test first.
3. Move the address list into a Redux slice (`addressSlice`) so checkout (branch 15) can reuse it. Which tests change?
4. Add a "Copy from profile" button in `AddressForm` that fills full name and phone from the logged-in user.
