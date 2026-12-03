# Request flows

One diagram per endpoint / user action, showing exactly which files and functions a request
passes through: middleware, validation, controller, service, database, emails, external services,
every error exit (`ApiError` → `errorHandler`) and the final response.

Diagrams are Mermaid: GitHub and VS Code (with a Mermaid preview extension) draw them automatically.
This index grows with every branch. It lists the flows that exist up to **14-cart-wishlist**.

| Module   | Endpoint / action                                                                           | Flow                                                     |
| -------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| app      | App load: GET /api/auth/me, then cart + wishlist for customers                              | [session-restore](app/session-restore.md)                |
| app      | Any API call answering 401: logout also resets cart + wishlist                              | [session-expired](app/session-expired.md)                |
| app      | Route guards: ProtectedRoute, AdminRoute, GuestRoute                                        | [route-guards](app/route-guards.md)                      |
| auth     | /register submit (POST /api/auth/register)                                                  | [register](auth/register.md)                             |
| auth     | /login submit (POST /api/auth/login)                                                        | [login](auth/login.md)                                   |
| auth     | /admin/login submit (POST /api/auth/admin/login)                                            | [admin-login](auth/admin-login.md)                       |
| auth     | /login Continue with Google (POST /api/auth/google)                                         | [google-login](auth/google-login.md)                     |
| auth     | Logout button (POST /api/auth/logout)                                                       | [logout](auth/logout.md)                                 |
| auth     | /verify-email?token= (POST /api/auth/verify-email)                                          | [verify-email](auth/verify-email.md)                     |
| auth     | /forgot-password submit (POST /api/auth/forgot-password)                                    | [forgot-password](auth/forgot-password.md)               |
| auth     | /reset-password?token= submit (POST /api/auth/reset-password)                               | [reset-password](auth/reset-password.md)                 |
| account  | page action: open /account/profile                                                          | [view-profile](account/view-profile.md)                  |
| account  | PUT /api/users/profile                                                                      | [edit-profile](account/edit-profile.md)                  |
| account  | PUT /api/users/password                                                                     | [change-password](account/change-password.md)            |
| account  | GET /api/addresses                                                                          | [list-addresses](account/list-addresses.md)              |
| account  | POST /api/addresses                                                                         | [add-address](account/add-address.md)                    |
| account  | PUT /api/addresses/:id                                                                      | [edit-address](account/edit-address.md)                  |
| account  | DELETE /api/addresses/:id                                                                   | [delete-address](account/delete-address.md)              |
| account  | PATCH /api/addresses/:id/default                                                            | [set-default-address](account/set-default-address.md)    |
| catalog  | Home page load `/` (GET /api/products x2)                                                   | [home-page-load](catalog/home-page-load.md)              |
| catalog  | Shop search, filter, sort, pagination `/shop` (GET /api/products, GET /api/products/brands) | [browse-products](catalog/browse-products.md)            |
| catalog  | Product detail load `/product/:slug` (GET /api/products/:slug)                              | [product-detail-load](catalog/product-detail-load.md)    |
| catalog  | Load categories on Home and Shop (GET /api/categories)                                      | [load-categories](catalog/load-categories.md)            |
| app      | After login / session restore: GET /api/cart + GET /api/wishlist                            | [load-cart-and-wishlist](app/load-cart-and-wishlist.md)  |
| app      | Navbar cart and wishlist badges                                                             | [navbar-badges](app/navbar-badges.md)                    |
| cart     | Product card "Add to cart": POST /api/cart/items                                            | [add-to-cart-card](cart/add-to-cart-card.md)             |
| cart     | Product page "Add to cart": POST /api/cart/items                                            | [add-to-cart-detail](cart/add-to-cart-detail.md)         |
| cart     | Open /cart: GET /api/cart                                                                   | [view-cart](cart/view-cart.md)                           |
| cart     | Cart quantity − / +: PUT /api/cart/items/:productId                                         | [change-quantity](cart/change-quantity.md)               |
| cart     | Cart "Remove": DELETE /api/cart/items/:productId                                            | [remove-cart-item](cart/remove-cart-item.md)             |
| cart     | Cart "Clear cart": DELETE /api/cart                                                         | [clear-cart](cart/clear-cart.md)                         |
| wishlist | Heart on card / product page: POST or DELETE /api/wishlist/:productId                       | [toggle-wishlist](wishlist/toggle-wishlist.md)           |
| wishlist | Open /account/wishlist: GET /api/wishlist                                                   | [view-wishlist](wishlist/view-wishlist.md)               |
| wishlist | Wishlist page remove: DELETE /api/wishlist/:productId                                       | [remove-from-wishlist](wishlist/remove-from-wishlist.md) |
| wishlist | Wishlist "Move to cart": POST /api/cart/items then DELETE /api/wishlist/:productId          | [move-to-cart](wishlist/move-to-cart.md)                 |
