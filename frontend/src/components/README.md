# src/components/

Reusable UI building blocks. A component lives here when **two or more** pages use it; otherwise it stays inside its page file.

| Folder                        | Contents                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------ |
| [`common/`](common/README.md) | Generic pieces with no app knowledge: Button, Input, Spinner, Modal, EmptyState, Badge, Skeleton |
| [`auth/`](auth/README.md)     | Pieces shared by the auth pages: AuthCard, PasswordInput, GoogleButton                           |
| [`layout/`](layout/README.md) | Parts of the page frame: Navbar, Footer, UnverifiedBanner                                        |

Later branches add `product/`, `checkout/`, `order/` and `admin/` folders.
