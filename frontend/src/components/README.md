# src/components/

Reusable UI building blocks. A component lives here when **two or more** pages use it; otherwise it stays inside its page file.

| Folder                            | Contents                                                                                                                                                                                                 |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`common/`](common/README.md)     | Generic pieces with no app knowledge: Button, Input (+ Select, Textarea, Checkbox), Spinner, Modal, EmptyState, Badge, Skeleton, PriceTag, RatingStars, QuantitySelector, Pagination, ImageUploader (17) |
| [`auth/`](auth/README.md)         | Pieces shared by the auth pages: AuthCard, PasswordInput, GoogleButton                                                                                                                                   |
| `cart/`                           | CartDrawer, the right-side cart summary opened after adding a product                                                                                                                                     |
| [`checkout/`](checkout/README.md) | Checkout pieces: AddressForm (also used by the Addresses page)                                                                                                                                           |
| [`layout/`](layout/README.md)     | Parts of the page frame: Navbar, Footer, UnverifiedBanner                                                                                                                                                |
| [`product/`](product/README.md)   | Product pieces: ProductCard, ProductGrid, FilterSidebar (branch 13)                                                                                                                                      |
| [`order/`](order/README.md)       | Order pieces shared by checkout, order pages and (17) admin: timeline, items, totals, address                                                                                                            |
| [`admin/`](admin/README.md)       | Admin building blocks: DataTable, StatCard, PageHeader, LoadError (branch 17)                                                                                                                            |

Branch 16: [`product/`](product/README.md) gets `ReviewSection` (reviews on the product page).
