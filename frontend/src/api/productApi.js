/**
 * src/api/productApi.js – one small function per PUBLIC product endpoint of the backend.
 *
 * WHAT: The catalog's "API client" (shopease-learning/server/src/modules/products/product.routes.js).
 * WHY:  Pages call `productApi.list({ sort: 'newest' })` and never build URLs themselves.
 * RETURNS: thanks to the response interceptor (api/axios.js) every function resolves to the
 *          envelope { success, message, data, meta? } or rejects with { status, message, errors }.
 * USED BY: pages/public/HomePage, ShopPage, ProductDetailPage.
 * BRANCH 16: `reviewApi` (below). The admin product calls live in adminApi.js (branch 17).
 */
import api from './axios';

export const productApi = {
  // GET /api/products?keyword=&category=&minPrice=&maxPrice=&rating=&brand=&inStock=&isFeatured=&sort=&page=&limit=
  // → data: [product cards], meta: { page, limit, total, pages }.
  // `{ params }` makes Axios build the query string for us: { page: 2 } → "?page=2".
  // The server only reads the names it knows (a WHITELIST), so extra params are harmless.
  list: (params) => api.get('/products', { params }),
  // GET /api/products/:slug → one product with its category { name, slug, parent }.
  // A SLUG is the readable, URL-safe version of a name: "Cotton T-Shirt" → "cotton-t-shirt".
  // 404 "Product not found" when the slug is unknown or the product is hidden (isActive false).
  getBySlug: (slug) => api.get(`/products/${encodeURIComponent(slug)}`),
  // GET /api/products/brands → ['Adidas', 'Nike', …] (the brand filter's options)
  brands: () => api.get('/products/brands'),
};

/*
 * reviewApi (branch 16) – one function per review endpoint of the backend
 * (server/src/modules/reviews/review.routes.js + the /products/:id/reviews routes).
 *
 * WHY TWO URL SHAPES? Reviews BELONG to a product, so listing and creating live under the
 * product (`/products/:productId/reviews`). Editing and deleting only need the review's own
 * id, so they use the short `/reviews/:id`.
 * RETURNS: the envelope { success, message, data, meta? } or rejects with { status, message, errors }.
 * USED BY: components/product/ReviewSection.jsx
 */
export const reviewApi = {
  // GET /api/products/:id/reviews?page&limit – public, newest first, only visible reviews.
  // → { data: [{ _id, rating, title, comment, user: { _id, name }, createdAt }], meta: { page, pages, total } }
  list: (productId, params) => api.get(`/products/${productId}/reviews`, { params }),
  // GET /api/products/:id/sample-reviews – preview content, separate from customer ratings.
  sampleList: (productId) => api.get(`/products/${productId}/sample-reviews`),
  // GET /api/products/:id/reviews/eligibility – logged in. "May I review this product?"
  // → { canReview: true } or { canReview: false, reason, review? } (review = my existing one)
  eligibility: (productId) => api.get(`/products/${productId}/reviews/eligibility`),
  // POST /api/products/:id/reviews { rating, title?, comment } – customers with a DELIVERED
  // order containing the product. 403 = not delivered yet, 409 = already reviewed.
  create: (productId, body) => api.post(`/products/${productId}/reviews`, body),
  // PUT /api/reviews/:id { rating, title?, comment } – only the author (404 for anyone else)
  update: (id, body) => api.put(`/reviews/${id}`, body),
  // DELETE /api/reviews/:id – the author (or an admin, used in branch 17)
  remove: (id) => api.delete(`/reviews/${id}`),
};
