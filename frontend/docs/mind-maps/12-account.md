# Mind map – 12 Account (profile, password, addresses)

Following [00 – How to think (frontend)](00-how-to-think-frontend.md).

```mermaid
mindmap
  root((12 Account))
    Journeys
      Customer edits name / phone → Navbar updates
      Customer changes password → stays logged in
      Customer saves up to 5 addresses
      Picks a default address for checkout
    API
      PUT /users/profile
      PUT /users/password → fresh token
      GET POST /addresses
      PUT DELETE /addresses/:id
      PATCH /addresses/:id/default → whole list
    Routes
      ProtectedRoute → AccountLayout
      /account/profile
      /account/addresses
    State
      user + token in Redux auth
      address list in page useState
      form values in React Hook Form
    Components
      Select Textarea Checkbox
      checkout/AddressForm (reused in 15)
    Update strategies
      pessimistic: save, edit, delete
      optimistic: set default + rollback
    Tests
      stateful MSW addresses db
      token refresh after password change
```

## 1. Users and journeys

| Actor    | Can                                                                           | Must never                              |
| -------- | ----------------------------------------------------------------------------- | --------------------------------------- |
| Guest    | –                                                                             | open `/account/*` (→ `/login?redirect`) |
| Customer | edit name/phone, change password, list/add/edit/delete addresses, set default | see or change someone else's addresses  |
| Admin    | –                                                                             | use account pages (→ `/admin`)          |

Key journeys:

- _Customer changes the password → the server invalidates the old token → the page stores the fresh token → the next request still works._
- _Customer with 2 addresses clicks "Set as default" on Work → badge moves immediately → server confirms (or the badge moves back)._

## 2. API contract (backend `users` and `addresses` modules)

| Method + path                  | Body                                     | `data` on success          | Typical errors                                        |
| ------------------------------ | ---------------------------------------- | -------------------------- | ----------------------------------------------------- |
| PUT `/users/profile`           | `{ name?, phone? }` (`phone: ""` clears) | updated user               | 400 field errors, 401                                 |
| PUT `/users/password`          | `{ currentPassword, newPassword }`       | `{ token }`                | 401 wrong current (**not** a logout), 400 same/Google |
| GET `/addresses`               | –                                        | list, default first        | 401                                                   |
| POST `/addresses`              | address fields + `isDefault?`            | new address (201)          | 400 fields, 400 "at most 5"                           |
| PUT `/addresses/:id`           | address fields + `isDefault?`            | updated address            | 400, 404                                              |
| DELETE `/addresses/:id`        | –                                        | null                       | 404                                                   |
| PATCH `/addresses/:id/default` | –                                        | the **whole** updated list | 404                                                   |

## 3. Rules the UI must respect

- R1: Same validation rules and messages as the server (phone `03XXXXXXXXX`, postal code 5 digits, provinces/labels from fixed lists, lengths).
- R2: Store the token returned by change-password (old tokens die).
- R3: A 401 from `/users/password` means "wrong current password", not "session over" (handled in `api/axios.js` since branch 11).
- R4: Max 5 addresses: hide "Add address" at the limit; still show the server's message if it refuses.
- R5: The first address is always the default; deleting the default moves it (server decides → refetch).
- R6: Never send `user`/`_id`/`country` in the address body (the server ignores them anyway).

## 4. State decisions

| Data                         | Where                                | Why                                                    |
| ---------------------------- | ------------------------------------ | ------------------------------------------------------ |
| user (name, phone), token    | Redux `auth` (`setUser`, `setToken`) | Navbar and guards read it                              |
| address list                 | `useState` in AddressesPage          | only this page needs it now (checkout fetches its own) |
| which modal is open          | `useState` (`editing`, `deleting`)   | one page                                               |
| form values / errors / dirty | React Hook Form                      | per form                                               |

## 5. Error cases → what the user sees

| Case                            | UI                                                     |
| ------------------------------- | ------------------------------------------------------ |
| invalid fields                  | messages under fields, **no request**                  |
| server field error (400)        | message under that field + toast                       |
| wrong current password (401)    | message under "Current password"; still logged in      |
| 6th address (400)               | toast "You can save at most 5 addresses"               |
| list fails to load              | "Could not load your addresses" + "Try again"          |
| set default fails               | badge jumps back (rollback) + toast                    |
| delete fails                    | dialog stays open, card stays, toast                   |
| token expired on the page (401) | logout + "Your session has ended…" + `/login?redirect` |

## 6. Tests (what proves it)

See [the module guide](../modules/12-account.md#tests). 61 new tests (211 in total), ~99.6% line coverage.
