/**
 * src/api/adminApi.js – one small function per ADMIN endpoint of the backend.
 *
 * WHAT: The API client for the whole admin panel: dashboard, reports, image uploads,
 *       categories, products, stock, orders, customers, reviews and coupons.
 * WHY:  Admin pages call `adminApi.products(params)` and never need to know URLs or HTTP
 *       methods. Every route here is protected on the server by `protect` + `authorize('admin')`,
 *       so a customer's token gets a 403 even if they skip our AdminRoute guard.
 * WHERE: admin page → THIS FILE → api/axios.js (adds the JWT) → server /api/admin/*
 * RETURNS: like every API file, each function resolves to { success, message, data, meta? }
 *          (list endpoints add `meta: { page, pages, total }` for pagination) or rejects
 *          with { status, message, errors }.
 * USED BY: pages/admin/* and components/common/ImageUploader.jsx (all lazy-loaded, so this
 *          file is only downloaded by admins – see docs/concepts/18-code-splitting-lazy-loading.md).
 */
import api from './axios';

// Uploads can be slow (a 2 MB photo on a mobile connection), so they get a longer timeout
const UPLOAD_TIMEOUT_MS = 60000;

export const adminApi = {
  // ----- Dashboard & reports -----
  // GET /api/admin/dashboard/stats?range=7d|30d|12m → KPIs, chart series, recent orders, top products
  stats: (range) => api.get('/admin/dashboard/stats', { params: { range } }),
  // GET /api/admin/reports/sales?from&to&groupBy=day|week|month → { totals, rows, byCategory, topProducts }
  salesReport: (params) => api.get('/admin/reports/sales', { params }),

  // ----- Images -----
  // POST /api/uploads/image?folder=products (multipart/form-data, field "image") → { url, publicId }
  uploadImage: (file, folder = 'products', onProgress) => {
    // FormData = the browser's way to send FILES. Axios sees it and sets the
    // "multipart/form-data" Content-Type (with the boundary) by itself.
    const form = new FormData();
    form.append('image', file); // the server reads it with multer's upload.single('image')
    return api.post(`/uploads/image?folder=${folder}`, form, {
      timeout: UPLOAD_TIMEOUT_MS,
      // Axios calls this while the file is being sent; we turn bytes into a 0–100 percentage
      onUploadProgress: (e) => onProgress?.(Math.round((e.loaded * 100) / (e.total || 1))),
    });
  },
  // DELETE /api/uploads/image { publicId } – removes an image that was uploaded but never saved
  // (axios needs `data` to send a body with DELETE)
  deleteUpload: (publicId) => api.delete('/uploads/image', { data: { publicId } }),

  // ----- Categories -----
  // GET /api/admin/categories – ALL categories (hidden ones too) with a productCount each
  categories: () => api.get('/admin/categories'),
  // POST/PUT/DELETE /api/categories(/:id) – the write routes are shared with the public module
  createCategory: (body) => api.post('/categories', body),
  updateCategory: (id, body) => api.put(`/categories/${id}`, body),
  deleteCategory: (id) => api.delete(`/categories/${id}`),

  // ----- Products -----
  // GET /api/admin/products?search&category&status&sort&page – inactive products included
  products: (params) => api.get('/admin/products', { params }),
  // GET /api/admin/products/:id – the full product, including stockHistory
  product: (id) => api.get(`/admin/products/${id}`),
  // GET /api/admin/products/low-stock – products at or below the low-stock level
  lowStock: () => api.get('/admin/products/low-stock'),
  createProduct: (body) => api.post('/products', body),
  updateProduct: (id, body) => api.put(`/products/${id}`, body),
  // A product that appears in an order is DEACTIVATED instead (order history stays correct)
  deleteProduct: (id) => api.delete(`/products/${id}`),
  // PATCH /api/products/:id/stock { mode: 'adjust'|'set', value, reason } – logged in stockHistory
  updateStock: (id, body) => api.patch(`/products/${id}/stock`, body),

  // ----- Orders -----
  // GET /api/admin/orders?status&paymentStatus&from&to&search&page
  orders: (params) => api.get('/admin/orders', { params }),
  // GET /api/orders/:id – admins may open ANY order through the normal order route
  order: (id) => api.get(`/orders/${id}`),
  // PATCH /api/admin/orders/:id/status { status, note?, trackingNumber? } – the server refuses
  // transitions that are not in its table (same table as ORDER_TRANSITIONS in utils/constants.js)
  updateOrderStatus: (id, body) => api.patch(`/admin/orders/${id}/status`, body),

  // ----- Customers -----
  // GET /api/admin/users?search&status&page – customers with orderCount and totalSpent
  customers: (params) => api.get('/admin/users', { params }),
  // GET /api/admin/users/:id → { user, orders }
  customer: (id) => api.get(`/admin/users/${id}`),
  // PATCH /api/admin/users/:id/status { isActive } – a deactivated customer cannot log in
  setCustomerStatus: (id, isActive) => api.patch(`/admin/users/${id}/status`, { isActive }),

  // ----- Reviews -----
  // GET /api/admin/reviews?rating&visibility&page
  reviews: (params) => api.get('/admin/reviews', { params }),
  // PATCH /api/admin/reviews/:id/visibility { isVisible } – also recalculates the product rating
  setReviewVisibility: (id, isVisible) =>
    api.patch(`/admin/reviews/${id}/visibility`, { isVisible }),
  deleteReview: (id) => api.delete(`/reviews/${id}`),

  // ----- Coupons -----
  // GET /api/admin/coupons – each coupon has a computed `state` (active, expired, used-up…)
  coupons: () => api.get('/admin/coupons'),
  createCoupon: (body) => api.post('/admin/coupons', body),
  updateCoupon: (id, body) => api.put(`/admin/coupons/${id}`, body),
  // A coupon that was already used is deactivated instead of deleted
  deleteCoupon: (id) => api.delete(`/admin/coupons/${id}`),
};
