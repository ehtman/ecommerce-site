/**
 * tests/msw/handlers/account.js – the MOCK API for the account module (branch 12):
 * PUT /users/profile, PUT /users/password and the five /addresses routes.
 *
 * WHAT: Like the real server, these handlers REMEMBER changes: adding an address and then
 *       asking for the list returns the new one. The "database" is a plain array in this file.
 * WHY STATEFUL? The Addresses page re-fetches the list after every save. A mock that always
 *       answered the same list could not prove that the new address really shows up.
 * ISOLATION: tests call resetAccountDb() in a beforeEach, so every test starts with the same
 *       two addresses (tests must never depend on each other's leftovers).
 * WHY A FUNCTION (accountHandlers())? This file uses url/ok/fail from ../handlers.js, and
 *       ../handlers.js imports this file. Building the list LATER (when handlers.js calls the
 *       function) avoids using `url` before handlers.js has defined it (a circular import).
 * Business rules copied from the backend's address.service.js and user.service.js.
 */
import { http } from 'msw';
import { fail, ok, url } from '../handlers';
import { CUSTOMER_TOKEN, GOOD_PASSWORD, customer } from '../fixtures';
import { NEW_CUSTOMER_TOKEN, initialAddresses } from '../fixtures/account';

const MAX_ADDRESSES = 5; // server: LIMITS.MAX_ADDRESSES

// ----- the in-memory "database" -----
let addresses = initialAddresses();
let nextId = 100; // ids for new addresses: 'a100', 'a101'…

export function resetAccountDb(list = initialAddresses()) {
  addresses = list;
  nextId = 100;
}

// A copy of the current rows (tests can look inside the "database")
export const accountDb = () => addresses.map((a) => ({ ...a }));

// Same order as the server: the default first, then newest first
const sorted = () =>
  [...addresses].sort(
    (a, b) => Number(b.isDefault) - Number(a.isDefault) || b.createdAt.localeCompare(a.createdAt),
  );

// Only the customer's tokens are accepted (old one, or the fresh one after a password change)
const isCustomer = (request) =>
  [`Bearer ${CUSTOMER_TOKEN}`, `Bearer ${NEW_CUSTOMER_TOKEN}`].includes(
    request.headers.get('authorization'),
  );
const unauthorized = () => fail(401, 'Not authorized, token failed');

// The fields a client may set (mass assignment protection, like the server's pick())
const FIELDS = [
  'label',
  'fullName',
  'phone',
  'addressLine1',
  'addressLine2',
  'city',
  'province',
  'postalCode',
];
const pick = (body) => Object.fromEntries(FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));

const makeDefault = (id) => {
  addresses = addresses.map((a) => ({ ...a, isDefault: a._id === id }));
};
const notFound = () => fail(404, 'Address not found');

export const accountHandlers = () => [
  // ----- profile -----
  http.put(url('/users/profile'), async ({ request }) => {
    if (!isCustomer(request)) return unauthorized();
    const { name, phone } = await request.json();
    const user = { ...customer, updatedAt: '2026-11-17T10:00:00.000Z' };
    if (name !== undefined) user.name = name.trim();
    if (phone) user.phone = phone; // "" = remove the phone → no `phone` key at all
    return ok('Profile updated', user);
  }),

  http.put(url('/users/password'), async ({ request }) => {
    if (!isCustomer(request)) return unauthorized();
    const { currentPassword, newPassword } = await request.json();
    if (currentPassword !== GOOD_PASSWORD) {
      return fail(401, 'Current password is incorrect', [
        { field: 'currentPassword', message: 'Current password is incorrect' },
      ]);
    }
    if (currentPassword === newPassword) {
      return fail(400, 'New password must be different', [
        { field: 'newPassword', message: 'New password must be different' },
      ]);
    }
    return ok('Password updated', { token: NEW_CUSTOMER_TOKEN });
  }),

  // ----- addresses -----
  http.get(url('/addresses'), ({ request }) => {
    if (!isCustomer(request)) return unauthorized();
    return ok('Addresses fetched', sorted());
  }),

  http.post(url('/addresses'), async ({ request }) => {
    if (!isCustomer(request)) return unauthorized();
    if (addresses.length >= MAX_ADDRESSES) {
      return fail(400, `You can save at most ${MAX_ADDRESSES} addresses`);
    }
    const body = await request.json();
    const address = {
      ...pick(body),
      _id: `a${nextId++}`,
      user: customer._id,
      country: 'Pakistan',
      isDefault: addresses.length === 0, // the first address is always the default
      createdAt: new Date(Date.UTC(2026, 10, 1, 0, 0, nextId)).toISOString(), // newer each time
      updatedAt: '2026-11-17T10:00:00.000Z',
    };
    addresses.push(address);
    if (body.isDefault) makeDefault(address._id);
    return ok(
      'Address added',
      addresses.find((a) => a._id === address._id),
      201,
    );
  }),

  http.put(url('/addresses/:id'), async ({ request, params }) => {
    if (!isCustomer(request)) return unauthorized();
    const index = addresses.findIndex((a) => a._id === params.id);
    if (index === -1) return notFound();
    const body = await request.json();
    addresses[index] = { ...addresses[index], ...pick(body) };
    if (body.isDefault) makeDefault(params.id);
    return ok(
      'Address updated',
      addresses.find((a) => a._id === params.id),
    );
  }),

  http.delete(url('/addresses/:id'), ({ request, params }) => {
    if (!isCustomer(request)) return unauthorized();
    const removed = addresses.find((a) => a._id === params.id);
    if (!removed) return notFound();
    addresses = addresses.filter((a) => a._id !== params.id);
    // The default was deleted → the newest remaining address takes over
    if (removed.isDefault && addresses.length) {
      const newest = [...addresses].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      makeDefault(newest._id);
    }
    return ok('Address deleted');
  }),

  http.patch(url('/addresses/:id/default'), ({ request, params }) => {
    if (!isCustomer(request)) return unauthorized();
    if (!addresses.some((a) => a._id === params.id)) return notFound();
    makeDefault(params.id);
    return ok('Default address updated', sorted());
  }),
];
