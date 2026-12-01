/**
 * src/api/productApi.js – one small function per PUBLIC product endpoint of the backend.
 *
 * WHAT: The catalog's "API client" (shopease-learning/server/src/modules/products/product.routes.js).
 * WHY:  Pages call `productApi.list({ sort: 'newest' })` and never build URLs themselves.
 * RETURNS: thanks to the response interceptor (api/axios.js) every function resolves to the
 *          envelope { success, message, data, meta? } or rejects with { status, message, errors }.
 * USED BY: pages/public/HomePage, ShopPage, ProductDetailPage.
 * LATER: branch 16 adds `reviewApi` to this file, branch 17 the admin product calls (adminApi.js).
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
