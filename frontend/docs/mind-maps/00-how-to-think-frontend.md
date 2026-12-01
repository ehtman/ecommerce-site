# How to think about ANY frontend module

The backend mind map starts from **data**. A frontend module starts from the **user's journey** and the **API contract** that already exists. Think in this order; each step feeds the next. Every client module mind map follows these headings.

```mermaid
mindmap
  root((New UI module))
    1 Users and journeys
      Who? guest / customer / admin
      What do they want to do?
      Happy path, step by step
    2 API contract
      Which endpoints?
      Request body, response data
      Error statuses and messages
    3 Screens and routes
      One URL per screen
      Who may open it? guard
      Layout: store / account / admin
    4 State
      Local useState?
      Global Redux slice?
      URL search params?
      Server cache: refetch when?
    5 Components
      Reuse common ones
      New shared vs page-only
    6 Forms and validation
      Zod schema = server rules
      Server field errors
    7 UI states
      loading / empty / error / success
      disabled while submitting
    8 Accessibility
      labels, roles, focus, keyboard
    9 Tests
      unit: schemas, slices
      page: render, validate, submit, error, guard
    10 Docs
      module guide + mind map
      folder READMEs, changelog
```

## The flow

```mermaid
flowchart LR
  J[Journeys] --> C[API contract] --> R[Screens + routes] --> S[State] --> K[Components]
  K --> F[Forms] --> U[UI states] --> A[A11y] --> T[Tests] --> D[Docs]
  T -. finds gaps .-> U
```

## Questions to ask at each step

### 1. Users and journeys

- [ ] Who are the **actors** (guest, customer, admin)?
- [ ] Write each journey as steps: "guest opens /account → is sent to login → logs in → lands back on /account".
- [ ] What must **never** happen? (a customer sees the admin panel; a logged-in user sees the login form)

### 2. API contract

- [ ] Read the backend module guide / Swagger (`/api/docs`). Which endpoints does this UI need?
- [ ] What exactly is in `data`? Which `errors[].field` values can come back?
- [ ] Which statuses mean what for the user (400, 401, 403, 404, 409, 429)?

### 3. Screens and routes

- [ ] One URL per screen. Can the URL be **shared/bookmarked**? Then filters/tokens go in the URL.
- [ ] Which guard: public, `GuestRoute`, `ProtectedRoute`, `AdminRoute`?
- [ ] Should it be **lazy-loaded** (rarely used, big)?

### 4. State

- [ ] Only this component needs it → `useState`.
- [ ] Many unrelated components need it → Redux slice.
- [ ] Should survive reload / be shareable → URL (search params) or storage.
- [ ] When does the data become stale? When do we refetch?

### 5. Components

- [ ] Which `common/` components can I reuse?
- [ ] Is my new component used by 2+ pages? → `components/`. Only one page? → keep it in the page file.

### 6. Forms and validation

- [ ] Zod schema with the **same** limits and messages as the server.
- [ ] `applyServerErrors` for server field errors.
- [ ] Which fields must **not** be sent (confirmPassword, read-only fields)?

### 7. UI states (for every screen)

- [ ] **Loading**: spinner or skeleton? Disable buttons while submitting.
- [ ] **Empty**: an `EmptyState` with a next step.
- [ ] **Error**: toast and/or inline message; can the user retry?
- [ ] **Success**: toast, redirect, updated store?

### 8. Accessibility

- [ ] Every input has a label; errors are linked (`aria-describedby`, `aria-invalid`).
- [ ] Every icon-only button has an `aria-label`.
- [ ] Works with the keyboard only (Tab, Enter, Escape).

### 9. Tests

- [ ] Unit: schemas, slices, helpers.
- [ ] Page: renders, validation (no request sent), success, API error, server field errors.
- [ ] Guards: every kind of visitor lands in the right place.

### 10. Docs

- [ ] Module guide (pages, routes, state, sequence diagrams) + this mind map + changelog + folder READMEs.

## Golden rules

1. **The server decides.** Client checks are for comfort; guards are UX.
2. **One source of truth.** A piece of data lives in exactly one place (store, URL, or component).
3. **Every screen has four states**: loading, empty, error, success.
4. **Test like a user.** Roles and labels, not class names.
5. **Never trust the URL.** Tokens and redirects from the URL are validated before use.
