# src/pages/public/

| File               | Route(s)                                                             | API calls                                                                  |
| ------------------ | -------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `HomePage.jsx`     | `/`                                                                  | – (placeholder; catalog in branch 13)                                      |
| `LoginPage.jsx`    | `/login?redirect=` (GuestRoute)                                      | `POST /auth/login`, `POST /auth/google`                                    |
| `RegisterPage.jsx` | `/register?redirect=` (GuestRoute)                                   | `POST /auth/register`                                                      |
| `EmailPages.jsx`   | `/verify-email?token=`, `/forgot-password`, `/reset-password?token=` | `POST /auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password` |
| `NotFoundPage.jsx` | `*` (and unknown `/admin/*`)                                         | –                                                                          |

Later: `ShopPage`, `ProductDetailPage` (13).
