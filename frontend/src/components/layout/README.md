# src/components/layout/

| File                   | What it does                                                                                                                                                     | Reads from the store                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `Navbar.jsx`           | Logo, Shop link (13), account menu (with "My orders" from 15) or Login/Register, mobile drawer, logout; branch 14: cart + wishlist `IconBadge`s (not for admins) | `auth.user`, `ui.mobileMenuOpen`, `cart.itemCount`, `wishlist.productIds` |
| `Footer.jsx`           | Store promises and account links (static)                                                                                                                        | –                                                                         |
| `UnverifiedBanner.jsx` | Yellow "please verify your email" bar with "Resend email" (customers only)                                                                                       | `auth.user`                                                               |

Later: categories menu + search (13).
