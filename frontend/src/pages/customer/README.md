# src/pages/customer/

Pages for logged-in customers, rendered inside `AccountLayout` (behind `ProtectedRoute`).

| File                | Route                                              | Notes                                                                                                                                                       |
| ------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ProfilePage.jsx`   | `/account/profile` (and `/account` redirects here) | Account summary + log out (confirm), edit name/phone (`isDirty`), change password (stores the fresh token)                                                  |
| `AddressesPage.jsx` | `/account/addresses`                               | Saved addresses (max 5): add/edit in a modal with `AddressForm`, delete with confirm, optimistic "Set as default" with rollback; loading/empty/error states |

| `CartPage.jsx` (14) | `/cart` (ProtectedRoute, MainLayout; not inside AccountLayout) | lines, quantity 1–10 ≤ stock with hints, remove, clear (confirm), server totals, free-shipping bar, Proceed to checkout → `/checkout` (branch 15) |
| `WishlistPage.jsx` (14) | `/account/wishlist` | saved products: Move to cart (add first, then remove), Remove |

Later: `CheckoutPage`, `OrdersPage`, `OrderDetailPage`, `OrderSuccessPage` (15).
