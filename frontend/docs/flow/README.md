# Request flows

One diagram per endpoint / user action, showing exactly which files and functions a request
passes through: middleware, validation, controller, service, database, emails, external services,
every error exit (`ApiError` → `errorHandler`) and the final response.

Diagrams are Mermaid: GitHub and VS Code (with a Mermaid preview extension) draw them automatically.
This index grows with every branch. It lists the flows that exist up to **17-admin**.

| Module   | Endpoint / action                                                                                        | Flow                                                          |
| -------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| app      | App load: GET /api/auth/me, then cart + wishlist for customers                                           | [session-restore](app/session-restore.md)                     |
| app      | Any API call answering 401: logout also resets cart + wishlist                                           | [session-expired](app/session-expired.md)                     |
| app      | Route guards: ProtectedRoute, AdminRoute, GuestRoute (updated: full lazy admin panel)                    | [route-guards](app/route-guards.md)                           |
| auth     | /register submit (POST /api/auth/register)                                                               | [register](auth/register.md)                                  |
| auth     | /login submit (POST /api/auth/login)                                                                     | [login](auth/login.md)                                        |
| auth     | /admin/login submit (POST /api/auth/admin/login)                                                         | [admin-login](auth/admin-login.md)                            |
| auth     | /login Continue with Google (POST /api/auth/google)                                                      | [google-login](auth/google-login.md)                          |
| auth     | Logout button (POST /api/auth/logout)                                                                    | [logout](auth/logout.md)                                      |
| auth     | /verify-email?token= (POST /api/auth/verify-email)                                                       | [verify-email](auth/verify-email.md)                          |
| auth     | /forgot-password submit (POST /api/auth/forgot-password)                                                 | [forgot-password](auth/forgot-password.md)                    |
| auth     | /reset-password?token= submit (POST /api/auth/reset-password)                                            | [reset-password](auth/reset-password.md)                      |
| account  | page action: open /account/profile                                                                       | [view-profile](account/view-profile.md)                       |
| account  | PUT /api/users/profile                                                                                   | [edit-profile](account/edit-profile.md)                       |
| account  | PUT /api/users/password                                                                                  | [change-password](account/change-password.md)                 |
| account  | GET /api/addresses                                                                                       | [list-addresses](account/list-addresses.md)                   |
| account  | POST /api/addresses                                                                                      | [add-address](account/add-address.md)                         |
| account  | PUT /api/addresses/:id                                                                                   | [edit-address](account/edit-address.md)                       |
| account  | DELETE /api/addresses/:id                                                                                | [delete-address](account/delete-address.md)                   |
| account  | PATCH /api/addresses/:id/default                                                                         | [set-default-address](account/set-default-address.md)         |
| catalog  | Home page load `/` (GET /api/products x2)                                                                | [home-page-load](catalog/home-page-load.md)                   |
| catalog  | Shop search, filter, sort, pagination `/shop` (GET /api/products, GET /api/products/brands)              | [browse-products](catalog/browse-products.md)                 |
| catalog  | Product detail load `/product/:slug` (GET /api/products/:slug)                                           | [product-detail-load](catalog/product-detail-load.md)         |
| catalog  | Load categories on Home and Shop (GET /api/categories)                                                   | [load-categories](catalog/load-categories.md)                 |
| app      | After login / session restore: GET /api/cart + GET /api/wishlist                                         | [load-cart-and-wishlist](app/load-cart-and-wishlist.md)       |
| app      | Navbar cart and wishlist badges                                                                          | [navbar-badges](app/navbar-badges.md)                         |
| cart     | Product card "Add to cart": POST /api/cart/items                                                         | [add-to-cart-card](cart/add-to-cart-card.md)                  |
| cart     | Product page "Add to cart": POST /api/cart/items                                                         | [add-to-cart-detail](cart/add-to-cart-detail.md)              |
| cart     | Open /cart: GET /api/cart                                                                                | [view-cart](cart/view-cart.md)                                |
| cart     | Cart quantity − / +: PUT /api/cart/items/:productId                                                      | [change-quantity](cart/change-quantity.md)                    |
| cart     | Cart "Remove": DELETE /api/cart/items/:productId                                                         | [remove-cart-item](cart/remove-cart-item.md)                  |
| cart     | Cart "Clear cart": DELETE /api/cart                                                                      | [clear-cart](cart/clear-cart.md)                              |
| wishlist | Heart on card / product page: POST or DELETE /api/wishlist/:productId                                    | [toggle-wishlist](wishlist/toggle-wishlist.md)                |
| wishlist | Open /account/wishlist: GET /api/wishlist                                                                | [view-wishlist](wishlist/view-wishlist.md)                    |
| wishlist | Wishlist page remove: DELETE /api/wishlist/:productId                                                    | [remove-from-wishlist](wishlist/remove-from-wishlist.md)      |
| wishlist | Wishlist "Move to cart": POST /api/cart/items then DELETE /api/wishlist/:productId                       | [move-to-cart](wishlist/move-to-cart.md)                      |
| checkout | /checkout – wizard steps (address, payment, review)                                                      | [checkout-steps](checkout/checkout-steps.md)                  |
| checkout | /checkout – apply coupon (POST /api/coupons/validate)                                                    | [apply-coupon](checkout/apply-coupon.md)                      |
| checkout | /checkout – remove coupon (client only)                                                                  | [remove-coupon](checkout/remove-coupon.md)                    |
| checkout | /checkout – place COD order (POST /api/orders)                                                           | [place-cod-order](checkout/place-cod-order.md)                |
| checkout | /checkout – card order + Stripe redirect (POST /api/orders, POST /api/payments/checkout-session)         | [card-payment-redirect](checkout/card-payment-redirect.md)    |
| orders   | /order-success/:id – load + payment polling (GET /api/orders/:id)                                        | [order-success-polling](orders/order-success-polling.md)      |
| orders   | /account/orders – my orders list (GET /api/orders/my)                                                    | [list-my-orders](orders/list-my-orders.md)                    |
| orders   | /account/orders/:id – order detail (GET /api/orders/:id)                                                 | [order-detail](orders/order-detail.md)                        |
| orders   | /account/orders/:id – cancel order (PATCH /api/orders/:id/cancel)                                        | [cancel-order](orders/cancel-order.md)                        |
| orders   | /account/orders/:id – pay now (POST /api/payments/checkout-session)                                      | [pay-now](orders/pay-now.md)                                  |
| reviews  | /product/:slug review list (GET /api/products/:id/reviews)                                               | [load-reviews](reviews/load-reviews.md)                       |
| reviews  | /product/:slug review side box (GET /api/products/:id/reviews/eligibility)                               | [review-eligibility](reviews/review-eligibility.md)           |
| reviews  | /product/:slug Write a review submit (POST /api/products/:id/reviews)                                    | [write-review](reviews/write-review.md)                       |
| reviews  | /product/:slug Edit your review save (PUT /api/reviews/:id)                                              | [edit-review](reviews/edit-review.md)                         |
| reviews  | /product/:slug Delete your review confirm (DELETE /api/reviews/:id)                                      | [delete-review](reviews/delete-review.md)                     |
| admin    | Dashboard load and range change `/admin` (GET /api/admin/dashboard/stats)                                | [dashboard-load](admin/dashboard-load.md)                     |
| admin    | Products list, search and filters `/admin/products` (GET /api/admin/products, GET /api/admin/categories) | [list-products](admin/list-products.md)                       |
| admin    | Create product `/admin/products/new` (POST /api/products)                                                | [create-product](admin/create-product.md)                     |
| admin    | Edit product `/admin/products/:id/edit` (GET /api/admin/products/:id, PUT /api/products/:id)             | [update-product](admin/update-product.md)                     |
| admin    | Delete product `/admin/products` (DELETE /api/products/:id)                                              | [delete-product](admin/delete-product.md)                     |
| admin    | Upload product image on product form (POST /api/uploads/image)                                           | [upload-product-image](admin/upload-product-image.md)         |
| admin    | Remove product image on product form (DELETE /api/uploads/image)                                         | [remove-product-image](admin/remove-product-image.md)         |
| admin    | Categories list `/admin/categories` (GET /api/admin/categories)                                          | [list-categories](admin/list-categories.md)                   |
| admin    | Create category `/admin/categories` (POST /api/categories)                                               | [create-category](admin/create-category.md)                   |
| admin    | Edit category `/admin/categories` (PUT /api/categories/:id)                                              | [update-category](admin/update-category.md)                   |
| admin    | Delete category `/admin/categories` (DELETE /api/categories/:id)                                         | [delete-category](admin/delete-category.md)                   |
| admin    | Inventory list `/admin/inventory` (GET /api/admin/products?sort=stock&status=active)                     | [list-inventory](admin/list-inventory.md)                     |
| admin    | Adjust stock `/admin/inventory` (GET /api/admin/products/:id, PATCH /api/products/:id/stock)             | [adjust-stock](admin/adjust-stock.md)                         |
| admin    | Orders list and filters `/admin/orders` (GET /api/admin/orders)                                          | [list-orders](admin/list-orders.md)                           |
| admin    | Admin order detail `/admin/orders/:id` (GET /api/orders/:id)                                             | [order-detail](admin/order-detail.md)                         |
| admin    | Update order status `/admin/orders/:id` (PATCH /api/admin/orders/:id/status)                             | [update-order-status](admin/update-order-status.md)           |
| admin    | Customers list `/admin/customers` (GET /api/admin/users)                                                 | [list-customers](admin/list-customers.md)                     |
| admin    | Customer detail `/admin/customers/:id` (GET /api/admin/users/:id)                                        | [customer-detail](admin/customer-detail.md)                   |
| admin    | Activate or deactivate customer `/admin/customers/:id` (PATCH /api/admin/users/:id/status)               | [toggle-customer-status](admin/toggle-customer-status.md)     |
| admin    | Reviews list for moderation `/admin/reviews` (GET /api/admin/reviews)                                    | [list-reviews](admin/list-reviews.md)                         |
| admin    | Hide or show review `/admin/reviews` (PATCH /api/admin/reviews/:id/visibility)                           | [toggle-review-visibility](admin/toggle-review-visibility.md) |
| admin    | Delete review `/admin/reviews` (DELETE /api/reviews/:id)                                                 | [delete-review](admin/delete-review.md)                       |
| admin    | Coupons list `/admin/coupons` (GET /api/admin/coupons)                                                   | [list-coupons](admin/list-coupons.md)                         |
| admin    | Create coupon `/admin/coupons` (POST /api/admin/coupons)                                                 | [create-coupon](admin/create-coupon.md)                       |
| admin    | Edit coupon `/admin/coupons` (PUT /api/admin/coupons/:id)                                                | [update-coupon](admin/update-coupon.md)                       |
| admin    | Delete coupon `/admin/coupons` (DELETE /api/admin/coupons/:id)                                           | [delete-coupon](admin/delete-coupon.md)                       |
| admin    | Sales report `/admin/reports` (GET /api/admin/reports/sales)                                             | [sales-report](admin/sales-report.md)                         |
| admin    | Export sales CSV `/admin/reports` (no request, built in the browser)                                     | [export-sales-csv](admin/export-sales-csv.md)                 |
