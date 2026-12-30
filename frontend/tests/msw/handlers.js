/**
 * tests/msw/handlers.js – the MOCK API: fake versions of every auth endpoint.
 *
 * WHAT: MSW (Mock Service Worker) catches the HTTP requests our app sends during tests and
 *       answers them with these handlers. Axios really sends the request; it just never
 *       leaves the computer.
 * WHY MSW (and not mocking axios)? Our code under test stays 100% real: the axios instance,
 *       the interceptors, the thunks. Only the network is fake. If we swapped axios for a
 *       stub, the interceptor bugs would hide from our tests.
 * HOW: these are the default "happy" answers. A test can override one endpoint just for
 *      itself with server.use(http.post(url('/auth/login'), () => …)).
 * Response shapes copy the real backend: { success, message, data } / { success:false, message, errors }.
 */
import { http, HttpResponse } from 'msw';
import { API_URL } from '../../src/utils/constants';
import {
  ADMIN_TOKEN,
  CUSTOMER_TOKEN,
  GOOD_PASSWORD,
  admin,
  customer,
  unverifiedCustomer,
} from './fixtures';
import { accountHandlers } from './handlers/account'; // branch 12: profile, password, addresses
import { catalogHandlers } from './handlers/catalog'; // branch 13: categories + products
import { cartHandlers } from './handlers/cart'; // branch 14: cart + wishlist
import { orderHandlers } from './handlers/orders.js'; // branch 15: checkout + orders
import { reviewHandlers } from './handlers/reviews'; // branch 16
import { adminHandlers } from './handlers/admin'; // branch 17: admin panel endpoints

// Full URL of an endpoint, e.g. url('/auth/login') → http://localhost:5000/api/auth/login
export const url = (path) => `${API_URL}${path}`;

/*
 * CORS, just like the real server's cors() middleware.
 * Our test "browser" (jsdom) runs on http://localhost:5173 (see vite.config.js) and the API
 * on http://localhost:5000: two different ORIGINS. Like a real browser, jsdom then
 *   1) sends a "preflight" OPTIONS request first (because we send JSON and an Authorization
 *      header), and
 *   2) only hands the response to our code if it says Access-Control-Allow-Origin.
 * Without these headers every request fails with "Network error". See
 * docs/concepts/10-frontend-security.md (CORS) and the "missing CORS headers" test.
 */
export const CLIENT_ORIGIN = 'http://localhost:5173';
const CORS_HEADERS = { 'Access-Control-Allow-Origin': CLIENT_ORIGIN };
const PREFLIGHT_HEADERS = {
  ...CORS_HEADERS,
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

// Helpers that build the backend's response envelopes (with CORS headers)
export const ok = (message, data = null, status = 200) =>
  HttpResponse.json({ success: true, message, data }, { status, headers: CORS_HEADERS });
export const fail = (status, message, errors) =>
  HttpResponse.json(
    { success: false, message, ...(errors ? { errors } : {}) },
    { status, headers: CORS_HEADERS },
  );

// Who does this Authorization header belong to? (like the server's `protect` middleware)
const userFromAuthHeader = (request) => {
  const header = request.headers.get('authorization');
  if (header === `Bearer ${CUSTOMER_TOKEN}`) return customer;
  if (header === `Bearer ${ADMIN_TOKEN}`) return admin;
  return null;
};

export const handlers = [
  // Answer every CORS preflight: "yes, this origin may send these methods and headers"
  http.options(
    url('/*'),
    () => new HttpResponse(null, { status: 204, headers: PREFLIGHT_HEADERS }),
  ),

  http.post(url('/auth/login'), async ({ request }) => {
    const { email, password } = await request.json();
    if (password !== GOOD_PASSWORD) return fail(401, 'Invalid email or password');
    const user = email === admin.email ? admin : customer;
    const token = user === admin ? ADMIN_TOKEN : CUSTOMER_TOKEN;
    return ok('Login successful', { token, user });
  }),

  http.post(url('/auth/password-setup'), () =>
    ok(
      'If this email belongs to an account that needs a password, a setup link has been sent.',
    ),
  ),

  http.post(url('/auth/admin/login'), async ({ request }) => {
    const { email, password } = await request.json();
    if (password !== GOOD_PASSWORD) return fail(401, 'Invalid email or password');
    if (email !== admin.email) return fail(403, 'Admin access only');
    return ok('Login successful', { token: ADMIN_TOKEN, user: admin });
  }),

  http.post(url('/auth/register'), async ({ request }) => {
    const { name, email } = await request.json();
    const user = { ...unverifiedCustomer, name, email };
    return ok(
      'Registration successful. Please check your email to verify your account.',
      { token: CUSTOMER_TOKEN, user },
      201,
    );
  }),

  http.post(url('/auth/google'), () =>
    ok('Login successful', { token: CUSTOMER_TOKEN, user: customer }),
  ),

  http.get(url('/auth/me'), ({ request }) => {
    const user = userFromAuthHeader(request);
    return user ? ok('Current user', user) : fail(401, 'Not authorized, token failed');
  }),

  http.post(url('/auth/logout'), () => ok('Logged out')),

  http.post(url('/auth/verify-email'), async ({ request }) => {
    const { token } = await request.json();
    if (token !== 'good-verify-token')
      return fail(400, 'Verification link is invalid or has expired');
    return ok('Email verified successfully', customer);
  }),

  http.post(url('/auth/resend-verification'), () => ok('Verification email sent')),

  http.post(url('/auth/forgot-password'), () =>
    ok('If an account exists for this email, a reset link has been sent'),
  ),

  http.post(url('/auth/reset-password'), async ({ request }) => {
    const { token } = await request.json();
    if (token !== 'good-reset-token') return fail(400, 'Reset link is invalid or has expired');
    return ok('Password reset successful. Please log in with your new password.');
  }),

  ...accountHandlers(),
  // branch 17 early: its GET /orders/:id and DELETE /reviews/:id answer only for the admin
  // token and fall through for customers (to the branch 15/16 mocks below)
  ...adminHandlers, // branch 17
  // branch 16 BEFORE 13: its GET /products/:slug answers only for the review product and
  // falls through (undefined) for every other slug, while 13's answers 404 for unknown slugs
  ...reviewHandlers, // branch 16: products/:slug (review product), reviews, eligibility
  ...catalogHandlers, // branch 13
  ...cartHandlers, // branch 14
  ...orderHandlers, // branch 15
];
