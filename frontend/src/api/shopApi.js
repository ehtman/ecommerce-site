/**
 * src/api/shopApi.js – API functions for the customer's "shop" data (addresses, categories,
 *   cart, wishlist, orders, coupons, payments).
 *
 * WHAT: One NAMED export per backend module, one function per route: `addressApi` (12,
 *       server: shopease-learning/server/src/modules/addresses/address.routes.js),
 *       `categoryApi` (13), `cartApi` and `wishlistApi` (14, server module "cart-wishlist":
 *       every route needs a logged-in CUSTOMER token, admins get 403). Later branches APPEND
 *       their objects to this file; branch 15 added `orderApi`, `couponApi` and `paymentApi`.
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
 *          store/slices/cartSlice.js, store/slices/wishlistSlice.js (cartApi, wishlistApi);
 *          CheckoutPage, OrderSuccessPage, OrdersPage, OrderDetailPage (orderApi, couponApi,
 *          paymentApi). Order lists also carry `meta` ({ page, limit, total, pages }).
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

// ----- Orders (branch 15) – server: modules/orders/order.routes.js -----
export const orderApi = {
  // POST /api/orders  { addressId, paymentMethod, couponCode?, note? } → the new order (201).
  // We send only CHOICES (which address, which coupon). Prices are never sent: the server
  // reads the cart from its own database and calculates every number itself.
  // Errors: 403 email not verified, 409 items unavailable (errors = [{ name, reason }]).
  place: (body) => api.post('/orders', body),
  // POST /api/orders/guest: public cash-on-delivery order from visitor cart and delivery details.
  placeGuest: (body) => api.post('/orders/guest', body),
  // GET /api/orders/my?page=&status= → data: orders, meta: { page, limit, total, pages }
  myOrders: (params) => api.get('/orders/my', { params }),
  // GET /api/orders/:id → one order with statusHistory (404 if it is not ours)
  get: (id) => api.get(`/orders/${id}`),
  // PATCH /api/orders/:id/cancel  { reason? } – only while pending/confirmed (else 400)
  cancel: (id, reason) => api.patch(`/orders/${id}/cancel`, { reason }),
};

// ----- Coupons (branch 15) -----
export const couponApi = {
  // POST /api/coupons/validate  { code } → a PREVIEW of the totals with this coupon:
  // { code, type, value, itemsPrice, discountPrice, shippingPrice, totalPrice }.
  // Nothing is saved; the coupon is checked AGAIN when the order is placed.
  validate: (code) => api.post('/coupons/validate', { code }),
};

// ----- Payments (branch 15) -----
export const paymentApi = {
  // POST /api/payments/checkout-session  { orderId } → { url } of a Stripe Checkout page.
  // The amount is taken from the order ON THE SERVER, never from us.
  createCheckoutSession: (orderId) => api.post('/payments/checkout-session', { orderId }),
};
