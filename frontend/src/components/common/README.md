# src/components/common/

Generic, app-independent components. They only receive props (no Redux, no API).

All of them are thin wrappers around the shadcn/ui primitives in `../ui/` (same props as before).

| File             | Exports                                                                                                           | Used by (branch 11)                                 |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `Button.jsx`     | `Button` (variants `primary`, `secondary`, `danger`, `ghost`; `loading` shows a spinner and disables)             | all forms, ConfirmDialog, ProfilePage               |
| `Input.jsx`      | `Input` (label + field + hint/error, linked with `aria-describedby`); branch 12: `Select`, `Textarea`, `Checkbox` | all forms, PasswordInput                            |
| `Spinner.jsx`    | `Spinner`, `FullPageSpinner`                                                                                      | Button, guards, App, AdminLayout, VerifyEmailPage   |
| `Modal.jsx`      | `Modal` (shadcn dialog styles; Escape / backdrop / ✕), `ConfirmDialog`                                            | ProfilePage (log out), AddressesPage (form, delete) |
| `EmptyState.jsx` | `EmptyState` (icon, title, message, action)                                                                       | AdminDashboardPage                                  |
| `Badge.jsx`      | `Badge` (coloured label)                                                                                          | ProfilePage                                         |
| `Skeleton.jsx`   | `Skeleton`, `CardSkeleton`                                                                                        | HomePage                                            |

Later: `Pagination`, `PriceTag`, `RatingStars`, `QuantitySelector` (13–14), `StatusBadge` (15), `ImageUploader` (17).
