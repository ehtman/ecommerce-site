/**
 * tests/msw/handlers/orders.js – the mock API for checkout and orders (branch 15).
 *
 * WHAT: Fake /coupons/validate, /orders and /payments endpoints (`orderHandlers`, spread into
 *       the default list by tests/msw/handlers.js), plus `checkoutStoreHandlers`: /addresses
 *       and /cart copies that share this file's "database" (so placing an order empties the
 *       cart). Branches 12/14 own the default /addresses and /cart mocks, so the checkout test
 *       files switch these copies on with `server.use(...checkoutStoreHandlers)`.
 * STATEFUL: placing an order empties the cart and cancelling changes the order, like the real
 *       server. Each test file calls resetOrdersDb() in beforeEach so tests stay independent.
 * WHY OWN ok()/fail()/url() HELPERS? handlers.js imports THIS file; importing its helpers back
 *       would be a circular import, and `url(...)` runs while the files are still loading.
 *       So we build the same envelopes (with the same CORS header) here.
 */
import { http, HttpResponse } from 'msw';
import { API_URL } from '../../../src/utils/constants';
import {
  STRIPE_URL,
  addresses,
  allOrders,
  cartFor,
  cartItems,
  makeOrder,
  newAddress,
  welcomePreview,
} from '../fixtures/orders';

const url = (path) => `${API_URL}${path}`;
const CORS_HEADERS = { 'Access-Control-Allow-Origin': 'http://localhost:5173' };
const ok = (message, data = null, status = 200, meta) =>
  HttpResponse.json(
    { success: true, message, data, ...(meta ? { meta } : {}) },
    { status, headers: CORS_HEADERS },
  );
const fail = (status, message, errors) =>
  HttpResponse.json(
    { success: false, message, ...(errors ? { errors } : {}) },
    { status, headers: CORS_HEADERS },
  );

// The mock "database". structuredClone = a deep copy, so tests never change the fixtures.
const db = {};
export function resetOrdersDb() {
  db.cart = structuredClone(cartItems);
  db.addresses = structuredClone(addresses);
  db.orders = structuredClone(allOrders);
}
resetOrdersDb();

// Exported so tests can reuse these helpers in server.use(...) overrides
export { ok as orderOk, fail as orderFail, url as orderUrl };

export const checkoutStoreHandlers = [
  // ----- addresses (branch 12 copy) -----
  http.get(url('/addresses'), () => ok('Addresses fetched', db.addresses)),
  http.post(url('/addresses'), async ({ request }) => {
    const body = await request.json();
    const saved = { ...newAddress, ...body, _id: newAddress._id };
    db.addresses.push(saved);
    return ok('Address added', saved, 201);
  }),

  // ----- cart (branch 14 copy) -----
  http.get(url('/cart'), () => ok('Cart fetched', cartFor(db.cart))),
  http.delete(url('/cart/items/:productId'), ({ params }) => {
    db.cart = db.cart.filter((i) => i.product._id !== params.productId);
    return ok('Item removed', cartFor(db.cart));
  }),
];

export const orderHandlers = [
  // ----- coupons -----
  http.post(url('/coupons/validate'), async ({ request }) => {
    const { code } = await request.json();
    if (code === 'WELCOME10') return ok('Coupon applied', welcomePreview);
    if (code === 'OLDCODE') return fail(400, 'Coupon expired');
    return fail(404, 'Coupon not found');
  }),

  // ----- orders -----
  http.post(url('/orders'), async ({ request }) => {
    const body = await request.json();
    if (!db.cart.length) return fail(400, 'Your cart is empty');
    const n = 100 + db.orders.length;
    const order = makeOrder(n, {
      status: 'pending',
      paymentMethod: body.paymentMethod,
      note: body.note,
      ...(body.couponCode
        ? { coupon: { code: body.couponCode }, discountPrice: 450, totalPrice: 4250 }
        : {}),
    });
    db.orders.unshift(order);
    db.cart = []; // the server empties the cart in the same transaction
    return ok('Order placed successfully', order, 201);
  }),

  http.get(url('/orders/my'), ({ request }) => {
    const params = new URL(request.url).searchParams;
    const page = Number(params.get('page')) || 1;
    const status = params.get('status');
    const list = status ? db.orders.filter((o) => o.status === status) : db.orders;
    const limit = 10;
    const data = list.slice((page - 1) * limit, page * limit);
    const meta = { page, limit, total: list.length, pages: Math.ceil(list.length / limit) || 1 };
    return ok('Orders fetched', data, 200, meta);
  }),

  http.get(url('/orders/:id'), ({ params }) => {
    const order = db.orders.find((o) => o._id === params.id);
    return order ? ok('Order fetched', order) : fail(404, 'Order not found');
  }),

  http.patch(url('/orders/:id/cancel'), async ({ params, request }) => {
    const { reason } = await request.json();
    const order = db.orders.find((o) => o._id === params.id);
    if (!order) return fail(404, 'Order not found');
    if (!['pending', 'confirmed'].includes(order.status)) {
      return fail(400, `Orders that are ${order.status} can no longer be cancelled`);
    }
    order.status = 'cancelled';
    order.statusHistory.push({
      status: 'cancelled',
      note: reason || 'Cancelled by customer',
      changedBy: order.user._id, // not populated in the PATCH answer (like the real server)
      at: '2026-11-12T08:00:00.000Z',
    });
    return ok('Order cancelled', order);
  }),

  // ----- payments -----
  http.post(url('/payments/checkout-session'), () =>
    ok('Checkout session created', { url: STRIPE_URL }),
  ),
];
