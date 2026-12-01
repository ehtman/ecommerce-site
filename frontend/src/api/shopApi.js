/**
 * src/api/shopApi.js – API functions for the customer's "shop" data (addresses, categories, …).
 *
 * WHAT: One NAMED export per backend module, one function per route: `addressApi` (12,
 *       server: shopease-learning/server/src/modules/addresses/address.routes.js),
 *       `categoryApi` (13), `cartApi` and `wishlistApi` (14, server module "cart-wishlist":
 *       every route needs a logged-in CUSTOMER token, admins get 403). Later branches APPEND
 *       their objects to this file: `orderApi`, `couponApi` and `paymentApi` (15).
 * WHY:  Pages never type URLs or HTTP methods. If the server renames a route, we change ONE line.
 * WHY ONE FILE? Each of these resources has only a handful of endpoints; one file per
 *       resource would be a lot of tiny files. Named exports keep them clearly separate.
 * RETURNS: like every API module, each function resolves to the envelope
 *          { success, message, data } or rejects with { status, message, errors }
 *          (that shape comes from the interceptors in api/axios.js).
 * SECURITY NOTE: the address requests never say WHOSE addresses we want. The server reads the
 *       owner from our token (Authorization header), so a customer can only ever see their own.
 * USED BY: pages/customer/AddressesPage.jsx, components/checkout/AddressForm.jsx (addressApi);
 *          store/slices/categorySlice.js (categoryApi);
 *          store/slices/cartSlice.js, store/slices/wishlistSlice.js (cartApi, wishlistApi).
 */
import api from './axios';

// ----- Addresses (branch 12) -----
export const addressApi = {
  // GET /api/addresses → my addresses, the default first, then newest first
  list: () => api.get('/addresses'),
  // POST /api/addresses  { label, fullName, phone, addressLine1, … } → the new address (201).
  // 400 "You can save at most 5 addresses" when the customer already has 5.
  create: (body) => api.post('/addresses', body),
  // PUT /api/addresses/:id → the updated address (404 when it is not mine)
  update: (id, body) => api.put(`/addresses/${id}`, body),
  // DELETE /api/addresses/:id → no data. If it was the default, the server picks a new one.
  remove: (id) => api.delete(`/addresses/${id}`),
  // PATCH /api/addresses/:id/default → the WHOLE updated list (so the page can redraw it)
  setDefault: (id) => api.patch(`/addresses/${id}/default`),
};

// ----- Categories (branch 13) – shopease-learning/server/src/modules/categories -----
export const categoryApi = {
  // GET /api/categories → every ACTIVE category, sorted by sortOrder then name.
  // Each one is { _id, name, slug, description, parent, image?, sortOrder }. `parent` is
  // null for a top-level category, or the _id of its parent (two levels: Men → T-Shirts).
  list: () => api.get('/categories'),
};

// ----- Cart + wishlist (branch 14) -----
/*
 * Every cart route answers with the WHOLE cart, already calculated by the server:
 *   { items: [{ product, quantity, lineTotal, issue }], itemCount, subtotal, shipping,
 *     total, hasIssues, freeShippingMin }
 * So after ANY change we simply replace our copy with the answer (server = source of truth).
 */
export const cartApi = {
  // GET /api/cart → the cart (an empty one is created the first time)
  get: () => api.get('/cart'),
  // POST /api/cart/items { productId, quantity } – same product again = quantities are ADDED
  add: (productId, quantity) => api.post('/cart/items', { productId, quantity }),
  // PUT /api/cart/items/:productId { quantity } – SET the quantity of one line (1–10)
  update: (productId, quantity) => api.put(`/cart/items/${productId}`, { quantity }),
  // DELETE /api/cart/items/:productId – remove one line
  remove: (productId) => api.delete(`/cart/items/${productId}`),
  // DELETE /api/cart – empty the whole cart
  clear: () => api.delete('/cart'),
};

/*
 * Every wishlist route answers { productIds: [...], items: [products shaped like cards] }.
 * The product id is in the URL (no body): the server uses $addToSet, so adding twice is safe.
 */
export const wishlistApi = {
  // GET /api/wishlist
  get: () => api.get('/wishlist'),
  // POST /api/wishlist/:productId – save a product
  add: (productId) => api.post(`/wishlist/${productId}`),
  // DELETE /api/wishlist/:productId – forget a product
  remove: (productId) => api.delete(`/wishlist/${productId}`),
};
