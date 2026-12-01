/**
 * tests/msw/fixtures.js – fake data the mock API answers with.
 *
 * WHAT: Users and tokens shaped EXACTLY like the real server's responses
 *       (see the backend's user model + toJSON plugin: `_id`, no password, timestamps).
 * WHY:  One place for test data. If the API shape changes, we update it here once.
 */
export const CUSTOMER_TOKEN = 'customer-token';
export const ADMIN_TOKEN = 'admin-token';
export const GOOD_PASSWORD = 'Secret123';

export const customer = {
  _id: '665f1c2e9b1e8a0012345678',
  name: 'Ali Khan',
  email: 'ali@example.com',
  role: 'customer',
  authProvider: 'local',
  isEmailVerified: true,
  isActive: true,
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-15T10:00:00.000Z',
};

export const unverifiedCustomer = { ...customer, isEmailVerified: false };

export const admin = {
  _id: '665f1c2e9b1e8a0087654321',
  name: 'Store Admin',
  email: 'admin@shopease.pk',
  role: 'admin',
  authProvider: 'local',
  isEmailVerified: true,
  isActive: true,
  createdAt: '2026-01-01T09:00:00.000Z',
  updatedAt: '2026-01-01T09:00:00.000Z',
};

// A ready-made Redux state for "this user is logged in" (skips the login form in tests)
export const loggedInAs = (user, token = user.role === 'admin' ? ADMIN_TOKEN : CUSTOMER_TOKEN) => ({
  auth: { user, token, status: 'idle' },
});
