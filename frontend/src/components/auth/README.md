# src/components/auth/

| File                | What it does                                                                    | Used by                                                    |
| ------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `AuthCard.jsx`      | The centred white card with title/subtitle around auth forms                    | LoginPage, RegisterPage, EmailPages                        |
| `PasswordInput.jsx` | `Input` + eye button to show/hide the password                                  | Login, Register, AdminLogin, ResetPassword (Profile in 12) |
| `GoogleButton.jsx`  | "OR" divider + Google's button; renders nothing without `VITE_GOOGLE_CLIENT_ID` | LoginPage                                                  |

In the reference app `AuthCard` and `PasswordInput` were exported from `LoginPage.jsx`. They moved here so page files only export components, which keeps Fast Refresh working.
