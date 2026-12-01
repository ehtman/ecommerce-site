/**
 * tests/msw/fixtures/account.js – fake data for the account module (branch 12).
 *
 * WHAT: Saved addresses shaped EXACTLY like the real API's (the backend's address model:
 *       `_id`, `user`, `country`, timestamps) and the fresh token change-password returns.
 * WHY A SEPARATE FILE? Every module keeps its own fixtures, so parallel branches never edit
 *       the same lines of tests/msw/fixtures.js.
 */
import { customer } from '../fixtures';

// The NEW token PUT /users/password answers with (the old one stops working on the server)
export const NEW_CUSTOMER_TOKEN = 'customer-token-after-password-change';

// The password change-password tests type as the new one
export const NEW_PASSWORD = 'NewSecret456';

// Builds one address; `overrides` replaces any field, e.g. makeAddress({ city: 'Karachi' })
export const makeAddress = (overrides = {}) => ({
  _id: 'a1',
  user: customer._id,
  label: 'Home',
  fullName: 'Ali Khan',
  phone: '03001234567',
  addressLine1: 'House 12, Street 4, Block B',
  addressLine2: 'Model Town',
  city: 'Lahore',
  province: 'Punjab',
  postalCode: '54000',
  country: 'Pakistan',
  isDefault: false,
  createdAt: '2026-02-01T10:00:00.000Z',
  updatedAt: '2026-02-01T10:00:00.000Z',
  ...overrides,
});

// The two addresses a fresh mock "database" starts with (the default one first, like the API)
export const initialAddresses = () => [
  makeAddress({ _id: 'a1', label: 'Home', isDefault: true }),
  makeAddress({
    _id: 'a2',
    label: 'Work',
    fullName: 'Ali Khan (office)',
    addressLine1: 'Office 7, Main Boulevard',
    addressLine2: '',
    city: 'Karachi',
    province: 'Sindh',
    postalCode: '75500',
    createdAt: '2026-02-02T10:00:00.000Z',
  }),
];

// Valid form input for a NEW address (what a test types into the AddressForm)
export const newAddressInput = {
  fullName: 'Sara Ahmed',
  phone: '03111234567',
  addressLine1: 'Flat 3, Blue Area',
  city: 'Islamabad',
  postalCode: '44000',
};
