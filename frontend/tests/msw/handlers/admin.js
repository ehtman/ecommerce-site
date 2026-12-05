/**
 * tests/msw/handlers/admin.js – the mock API for every admin endpoint (branch 17).
 *
 * WHAT: Happy-path answers for /admin/*, /uploads/image and the shared write routes
 *       (/products, /categories, /reviews, /orders/:id). Spread into the main handler list
 *       by ONE line in tests/msw/handlers.js.
 * HOW:  List endpoints read the query string (search, status, page…) and filter the fixtures,
 *       so filter and pagination tests can see the effect. A test can still override any
 *       endpoint for itself with server.use(…).
 * WHY OWN ok()/fail()/url() HELPERS? tests/msw/handlers.js imports THIS file. Importing its helpers
 *       back would be a circular import, and the helpers would not exist yet while this
 *       array is being built. Three tiny lines are cheaper than that trap.
 */
import { http, HttpResponse } from 'msw';
import { API_URL } from '../../../src/utils/constants';
import { ADMIN_TOKEN } from '../fixtures';
import {
  categories,
  coupons,
  customerDetail,
  customers,
  orderDetail,
  orders,
  productDetail,
  products,
  reviews,
  salesReport,
  stats,
} from '../fixtures/admin';

const url = (path) => `${API_URL}${path}`;
const CORS = { 'Access-Control-Allow-Origin': 'http://localhost:5173' };
const ok = (message, data = null, extra = {}, status = 200) =>
  HttpResponse.json({ success: true, message, data, ...extra }, { status, headers: CORS });

// Fake pagination: 2 rows per page, so 3 products make 2 pages
const PAGE_SIZE = 2;
const paginate = (rows, searchParams) => {
  const page = Number(searchParams.get('page') || 1);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const data = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return { data, meta: { page, pages, total: rows.length } };
};
const query = (request) => new URL(request.url).searchParams;
// GET /orders/:id and DELETE /reviews/:id are shared with the customer mocks of branches 15
// and 16. These copies answer only for the ADMIN token; for anyone else they return nothing,
// so MSW passes the request on to the customer mock (handlers.js lists adminHandlers first).
const isAdmin = (request) => request.headers.get('authorization') === `Bearer ${ADMIN_TOKEN}`;
// A list answer with pagination info, for tests that override a list endpoint
export const okList = (data, meta = { page: 1, pages: 1, total: data.length }) =>
  ok('List', data, { meta });
const fail = (status, message) =>
  HttpResponse.json({ success: false, message }, { status, headers: CORS });

/*
 * Reads the first file part of a multipart/form-data body:
 *   Content-Disposition: form-data; name="image"; filename="mug.png"
 *   Content-Type: image/png
 * WHY NOT request.formData()? Under jsdom the browser-side File class differs from Node's,
 * and Node's multipart parser refuses it. The raw text holds everything we want to check.
 */
export function readMultipart(text) {
  const disposition = text.match(/name="([^"]+)"; filename="([^"]+)"/);
  const type = text.match(/Content-Type: ([^\r\n]+)/i);
  return { field: disposition?.[1], filename: disposition?.[2], type: type?.[1] };
}

export const adminHandlers = [
  // ----- Dashboard & reports -----
  http.get(url('/admin/dashboard/stats'), () => ok('Dashboard stats', stats)),
  http.get(url('/admin/reports/sales'), () => ok('Sales report', salesReport)),

  // ----- Uploads -----
  http.post(url('/uploads/image'), async ({ request }) => {
    const { field, filename } = readMultipart(await request.text());
    if (field !== 'image') return fail(400, 'Please choose an image'); // multer's field name
    return ok(
      'Image uploaded',
      {
        url: `https://res.cloudinary.com/demo/image/upload/${filename}`,
        publicId: `up/${filename}`,
      },
      {},
      201,
    );
  }),
  http.delete(url('/uploads/image'), () => ok('Image deleted')),

  // ----- Categories -----
  http.get(url('/admin/categories'), () => ok('Categories', categories)),
  http.post(url('/categories'), async ({ request }) => {
    const body = await request.json();
    return ok('Category created', { _id: 'catNew', ...body }, {}, 201);
  }),
  http.put(url('/categories/:id'), () => ok('Category updated')),
  http.delete(url('/categories/:id'), () => ok('Category deleted')),

  // ----- Products -----
  http.get(url('/admin/products'), ({ request }) => {
    const q = query(request);
    const search = (q.get('search') || '').toLowerCase();
    const status = q.get('status');
    const rows = products.filter(
      (p) =>
        (!search ||
          p.name.toLowerCase().includes(search) ||
          p.sku.toLowerCase().includes(search)) &&
        (!status || (status === 'active') === p.isActive),
    );
    const { data, meta } = paginate(rows, q);
    return ok('Products', data, { meta });
  }),
  http.get(url('/admin/products/:id'), () => ok('Product', productDetail)),
  http.post(url('/products'), async ({ request }) => {
    const body = await request.json();
    return ok('Product created', { _id: 'prodNew', ...body }, {}, 201);
  }),
  http.put(url('/products/:id'), () => ok('Product updated')),
  http.delete(url('/products/:id'), () => ok('Product deleted')),
  http.patch(url('/products/:id/stock'), async ({ request }) => {
    const { mode, value } = await request.json();
    const stock = mode === 'set' ? value : productDetail.stock + value;
    return ok('Stock updated', { ...productDetail, stock });
  }),

  // ----- Orders -----
  http.get(url('/admin/orders'), ({ request }) => {
    const q = query(request);
    const status = q.get('status');
    const rows = orders.filter((o) => !status || o.status === status);
    const { data, meta } = paginate(rows, q);
    return ok('Orders', data, { meta });
  }),
  http.get(url('/orders/:id'), ({ request }) =>
    isAdmin(request) ? ok('Order', orderDetail) : undefined,
  ),
  http.patch(url('/admin/orders/:id/status'), async ({ request }) => {
    const { status } = await request.json();
    return ok(`Order marked as ${status}`, { ...orderDetail, status });
  }),

  // ----- Customers -----
  http.get(url('/admin/users'), ({ request }) => {
    const q = query(request);
    const status = q.get('status');
    const rows = customers.filter((c) => !status || (status === 'active') === c.isActive);
    const { data, meta } = paginate(rows, q);
    return ok('Customers', data, { meta });
  }),
  http.get(url('/admin/users/:id'), () => ok('Customer', customerDetail)),
  http.patch(url('/admin/users/:id/status'), async ({ request }) => {
    const { isActive } = await request.json();
    return ok(isActive ? 'Customer activated' : 'Customer deactivated', {
      ...customerDetail.user,
      isActive,
    });
  }),

  // ----- Reviews -----
  http.get(url('/admin/reviews'), ({ request }) => {
    const q = query(request);
    const visibility = q.get('visibility');
    const rows = reviews.filter((r) => !visibility || (visibility === 'visible') === r.isVisible);
    const { data, meta } = paginate(rows, q);
    return ok('Reviews', data, { meta });
  }),
  http.patch(url('/admin/reviews/:id/visibility'), async ({ request }) => {
    const { isVisible } = await request.json();
    return ok(isVisible ? 'Review is visible again' : 'Review hidden');
  }),
  http.delete(url('/reviews/:id'), ({ request }) =>
    isAdmin(request) ? ok('Review deleted') : undefined,
  ),

  // ----- Coupons -----
  http.get(url('/admin/coupons'), () => ok('Coupons', coupons)),
  http.post(url('/admin/coupons'), async ({ request }) => {
    const body = await request.json();
    return ok('Coupon created', { _id: 'cpnNew', ...body }, {}, 201);
  }),
  http.put(url('/admin/coupons/:id'), () => ok('Coupon updated')),
  http.delete(url('/admin/coupons/:id'), () => ok('Coupon deleted')),
];
