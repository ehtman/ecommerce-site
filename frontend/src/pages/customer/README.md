# src/pages/customer/

Pages for logged-in customers, rendered inside `AccountLayout` (behind `ProtectedRoute`).

| File                | Route                                              | Notes                                                                                                                                                       |
| ------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ProfilePage.jsx`   | `/account/profile` (and `/account` redirects here) | Account summary + log out (confirm), edit name/phone (`isDirty`), change password (stores the fresh token)                                                  |
| `AddressesPage.jsx` | `/account/addresses`                               | Saved addresses (max 5): add/edit in a modal with `AddressForm`, delete with confirm, optimistic "Set as default" with rollback; loading/empty/error states |

Later: `CartPage`, `WishlistPage` (14), `CheckoutPage`, `OrdersPage`, `OrderDetailPage`, `OrderSuccessPage` (15).
