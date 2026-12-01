# src/components/common/

Generic, app-independent components. They only receive props (no Redux, no API).

All of them are thin wrappers around the shadcn/ui primitives in `../ui/` (same props as before).

| File                   | Exports                                                                                                           | Used by (branch 11)                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `Button.jsx`           | `Button` (variants `primary`, `secondary`, `danger`, `ghost`; `loading` shows a spinner and disables)             | all forms, ConfirmDialog, ProfilePage               |
| `Input.jsx`            | `Input` (label + field + hint/error, linked with `aria-describedby`); branch 12: `Select`, `Textarea`, `Checkbox` | all forms, PasswordInput, AddressForm               |
| `Spinner.jsx`          | `Spinner`, `FullPageSpinner`                                                                                      | Button, guards, App, AdminLayout, VerifyEmailPage   |
| `Modal.jsx`            | `Modal` (shadcn dialog styles; Escape / backdrop / ✕), `ConfirmDialog`                                            | ProfilePage (log out), AddressesPage (form, delete) |
| `EmptyState.jsx`       | `EmptyState` (icon, title, message, action)                                                                       | AdminDashboardPage                                  |
| `Badge.jsx`            | `Badge` (coloured label)                                                                                          | ProfilePage                                         |
| `Skeleton.jsx`         | `Skeleton`, `CardSkeleton`                                                                                        | HomePage, ProductGrid, ProductDetailPage            |
| `PriceTag.jsx`         | `PriceTag` (price, crossed-out old price, `-N%`; `large`) – branch 13                                             | ProductCard, ProductDetailPage                      |
| `RatingStars.jsx`      | `RatingStars` (display only: 5 stars + count, one accessible label) – branch 13                                   | ProductCard, ProductDetailPage                      |
| `QuantitySelector.jsx` | `QuantitySelector` (− n +, bounded by `min`/`max`, controlled) – branch 13                                        | ProductDetailPage                                   |
| `Pagination.jsx`       | `Pagination` (‹ up to 5 numbers ›, `aria-current`, hidden for one page) – branch 13                               | ShopPage                                            |

Later: `RatingStars` input mode (16), `StatusBadge` (15), `ImageUploader` (17).
