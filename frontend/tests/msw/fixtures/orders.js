/**
 * tests/msw/fixtures/orders.js – fake data for checkout and orders (branch 15).
 *
 * WHAT: Addresses, a cart, a coupon preview and orders shaped EXACTLY like the real API
 *       (see the backend's cart.service getCartWithTotals, coupon.service previewCoupon and
 *       the order model: snapshot items, shippingAddress, statusHistory, totals).
 * NOTE: addresses and the cart belong to branches 12 and 14. They are here (as small copies)
 *       so branch 15 can be tested on its own; the integrator may merge them when stacking.
 */
import { customer } from '../fixtures.js';

export const addresses = [
  {
    _id: 'a00000000000000000000001',
    label: 'Home',
    fullName: 'Ali Khan',
    phone: '03001234567',
    addressLine1: 'House 12, Street 4, Gulberg',
    addressLine2: '',
    city: 'Lahore',
    province: 'Punjab',
    postalCode: '54000',
    isDefault: false,
  },
  {
    _id: 'a00000000000000000000002',
    label: 'Work',
    fullName: 'Ali Khan',
    phone: '03007654321',
    addressLine1: 'Office 5, Blue Area',
    addressLine2: 'Floor 3',
    city: 'Islamabad',
    province: 'Islamabad',
    postalCode: '44000',
    isDefault: true, // the default one is pre-selected at checkout
  },
];

// A new address as the server returns it after POST /addresses
export const newAddress = {
  _id: 'a00000000000000000000003',
  label: 'Other',
  fullName: 'Sara Khan',
  phone: '03111234567',
  addressLine1: 'Flat 9, Clifton Block 2',
  addressLine2: '',
  city: 'Karachi',
  province: 'Sindh',
  postalCode: '75600',
  isDefault: false,
};

// Two cart lines: 2 × Rs 1,500 + 1 × Rs 1,500 = Rs 4,500, shipping Rs 200
export const cartItems = [
  {
    product: {
      _id: 'p00000000000000000000001',
      name: 'Cotton Kurta',
      slug: 'cotton-kurta',
      price: 1500,
      image: 'https://res.cloudinary.com/demo/image/upload/kurta.jpg',
      stock: 10,
      isActive: true,
    },
    quantity: 2,
    lineTotal: 3000,
    issue: null,
  },
  {
    product: {
      _id: 'p00000000000000000000002',
      name: 'Leather Wallet',
      slug: 'leather-wallet',
      price: 1500,
      image: 'https://res.cloudinary.com/demo/image/upload/wallet.jpg',
      stock: 3,
      isActive: true,
    },
    quantity: 1,
    lineTotal: 1500,
    issue: null,
  },
];

// The full cart envelope `data` for a list of lines (same maths as the server)
export function cartFor(items) {
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const shipping = subtotal === 0 || subtotal >= 5000 ? 0 : 200;
  return {
    items,
    itemCount: items.reduce((n, i) => n + i.quantity, 0),
    subtotal,
    shipping,
    total: subtotal + shipping,
    hasIssues: items.some((i) => i.issue),
    freeShippingMin: 5000,
  };
}

// POST /coupons/validate { code: 'WELCOME10' } → 10% off Rs 4,500
export const welcomePreview = {
  code: 'WELCOME10',
  type: 'percentage',
  value: 10,
  itemsPrice: 4500,
  discountPrice: 450,
  shippingPrice: 200,
  totalPrice: 4250,
};

export const STRIPE_URL = 'https://checkout.stripe.com/c/pay/cs_test_123';

const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

/** Builds one order like GET /orders/:id returns it. Pass overrides for special cases. */
export function makeOrder(n, overrides = {}) {
  const status = overrides.status || ORDER_STATUSES[n % ORDER_STATUSES.length];
  return {
    _id: `o${String(n).padStart(23, '0')}`,
    orderNumber: `SE-2611-${String(1000 + n)}`,
    user: { _id: customer._id, name: customer.name, email: customer.email },
    items: [
      {
        product: 'p00000000000000000000001',
        name: 'Cotton Kurta',
        slug: 'cotton-kurta',
        sku: 'KURTA-01',
        image: 'https://res.cloudinary.com/demo/image/upload/kurta.jpg',
        price: 1500,
        quantity: 2,
        subtotal: 3000,
      },
    ],
    shippingAddress: { ...addresses[1] },
    paymentMethod: 'COD',
    paymentStatus: 'pending',
    status,
    itemsPrice: 3000,
    discountPrice: 0,
    shippingPrice: 200,
    totalPrice: 3200,
    statusHistory: [
      {
        status: 'pending',
        note: 'Order placed',
        changedBy: { _id: customer._id, name: customer.name, role: 'customer' },
        at: '2026-11-10T09:00:00.000Z',
      },
      ...(status === 'pending'
        ? []
        : [
            {
              status,
              note: '',
              changedBy: { _id: 'admin', name: 'Store Admin', role: 'admin' },
              at: '2026-11-11T12:30:00.000Z',
            },
          ]),
    ],
    createdAt: '2026-11-10T09:00:00.000Z',
    ...overrides,
  };
}

// 12 orders → page 1 has 10, page 2 has 2 (the server's limit is 10)
export const allOrders = Array.from({ length: 12 }, (_, i) => makeOrder(i + 1));
