# src/pages/public/

| File                    | Route(s)                                                                           | API calls                                                                      |
| ----------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `HomePage.jsx`          | `/`                                                                                | `GET /categories` (via `categorySlice`), `GET /products` ×2 (featured, newest) |
| `LoginPage.jsx`         | `/login?redirect=` (GuestRoute)                                                    | `POST /auth/login`, `POST /auth/google`                                        |
| `RegisterPage.jsx`      | `/register?redirect=` (GuestRoute)                                                 | `POST /auth/register`                                                          |
| `EmailPages.jsx`        | `/verify-email?token=`, `/forgot-password`, `/reset-password?token=`               | `POST /auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password`     |
| `NotFoundPage.jsx`      | `*` (and unknown `/admin/*`)                                                       | –                                                                              |
| `ShopPage.jsx`          | `/shop?keyword=&category=&minPrice=&maxPrice=&rating=&brand=&inStock=&sort=&page=` | `GET /products`, `GET /products/brands`, `GET /categories`                     |
| `ProductDetailPage.jsx` | `/product/:slug`                                                                   | `GET /products/:slug`, `GET /products?category=` (related)                     |
| `AboutPage.jsx`          | `/about`                                                                           | –                                                                              |
| `ContactPage.jsx`        | `/contact`                                                                         | `POST /contact`                                                               |
| `GuestCheckoutPage.jsx`  | `/checkout` for visitors and customers who have not verified email                 | `POST /orders/guest`                                                          |

The catalog pages (13) are public. Their filters live in the URL: see [concept 12](../../../docs/concepts/12-url-state-and-debouncing.md).

Branch 16: `ProductDetailPage` mounts `<ReviewSection product onRatingChange={reloadProduct} />` under the product info (`GET/POST /products/:id/reviews`, `GET …/eligibility`, `PUT/DELETE /reviews/:id`).
