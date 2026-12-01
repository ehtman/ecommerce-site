/**
 * src/api/shopApi.js – API functions for the customer's "shop" data (addresses for now).
 *
 * WHAT: One small object per backend module, one function per route. Branch 12 adds
 *       `addressApi` (server: shopease-learning/server/src/modules/addresses/address.routes.js).
 *       Later branches APPEND their objects to this file: `categoryApi` (13), `cartApi` and
 *       `wishlistApi` (14), `orderApi`, `couponApi` and `paymentApi` (15).
 * WHY:  Pages never type URLs or HTTP methods. If the server renames a route, we change ONE line.
 * RETURNS: like every API module, each function resolves to the envelope
 *          { success, message, data } or rejects with { status, message, errors }
 *          (that shape comes from the interceptors in api/axios.js).
 * SECURITY NOTE: the requests never say WHOSE addresses we want. The server reads the owner
 *       from our token (Authorization header), so a customer can only ever see their own.
 * USED BY: pages/customer/AddressesPage.jsx, components/checkout/AddressForm.jsx.
 */
import api from './axios';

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
