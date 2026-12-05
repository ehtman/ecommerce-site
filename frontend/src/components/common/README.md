# src/components/common/

Generic, app-independent components. They only receive props (no Redux, no API).

All of them are thin wrappers around the shadcn/ui primitives in `../ui/` (same props as before).

| File                   | Exports                                                                                                           | Used by (branch 11)                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `Button.jsx`           | `Button` (variants `primary`, `secondary`, `danger`, `ghost`; `loading` shows a spinner and disables)             | all forms, ConfirmDialog, ProfilePage                                |
| `Input.jsx`            | `Input` (label + field + hint/error, linked with `aria-describedby`); branch 12: `Select`, `Textarea`, `Checkbox` | all forms, PasswordInput, AddressForm, CheckoutPage, OrderDetailPage |
| `Spinner.jsx`          | `Spinner`, `FullPageSpinner`                                                                                      | Button, guards, App, AdminLayout, VerifyEmailPage                    |
| `Modal.jsx`            | `Modal` (shadcn dialog styles; Escape / backdrop / ✕), `ConfirmDialog`                                            | ProfilePage (log out), AddressesPage (form, delete)                  |
| `EmptyState.jsx`       | `EmptyState` (icon, title, message, action)                                                                       | catalog, cart, order and admin pages                                 |
| `Badge.jsx`            | `Badge` (coloured label), `StatusBadge` (branch 15: colour per order/payment status); coupon states (17)          | ProfilePage, order pages, admin pages                                |
| `Skeleton.jsx`         | `Skeleton`, `CardSkeleton`                                                                                        | HomePage, ProductGrid, ProductDetailPage, OrdersPage                 |
| `PriceTag.jsx`         | `PriceTag` (price, crossed-out old price, `-N%`; `large`) – branch 13                                             | ProductCard, ProductDetailPage                                       |
| `RatingStars.jsx`      | `RatingStars` (display only: 5 stars + count, one accessible label) – branch 13                                   | ProductCard, ProductDetailPage, ReviewSection, admin ReviewsPage     |
| `QuantitySelector.jsx` | `QuantitySelector` (− n +, bounded by `min`/`max`, controlled) – branch 13                                        | ProductDetailPage                                                    |
| `Pagination.jsx`       | `Pagination` (‹ up to 5 numbers ›, `aria-current`, hidden for one page) – branch 13                               | ShopPage, OrdersPage, admin list pages                               |
| `ImageUploader.jsx`    | Pick/drop images, check type + size, upload each one (multipart) with progress, remove (deletes unsaved uploads)  | ProductFormPage (17)                                                 |

Branch 16: `RatingStars.jsx` gets an **input mode** (`onChange` given → `RatingInput`, a keyboard-accessible radio group: arrows, Home/End, one Tab stop, `aria-invalid` + `aria-describedby`). Used by `ReviewSection`'s form. See [concept 17](../../../docs/concepts/17-accessible-inputs-and-server-eligibility.md).
