# src/pages/

One component per screen, grouped by who can see it.

| Folder                            | Contents                                                       |
| --------------------------------- | -------------------------------------------------------------- |
| [`public/`](public/README.md)     | Anyone: home, auth forms, email-link pages, 404                |
| [`customer/`](customer/README.md) | Logged-in customers (behind `ProtectedRoute`)                  |
| [`admin/`](admin/README.md)       | Admin login and admin pages (lazy-loaded, behind `AdminRoute`) |

Every page handles its four UI states: loading, empty, error, success.
