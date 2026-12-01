/**
 * tests/msw/fixtures/admin.js – fake data for the admin panel (branch 17).
 *
 * WHAT: Categories, products, orders, customers, reviews, coupons, dashboard stats and a sales
 *       report, shaped like the real server's admin responses (populated `category`, `user`…).
 * WHY A SEPARATE FILE? Each module keeps its own fixtures, so parallel branches don't edit the
 *       same file (see tests/msw/fixtures.js for the shared users and tokens).
 */
import { customer } from '../fixtures';

const IMG = 'https://res.cloudinary.com/demo/image/upload/sample.jpg';

// ----- Categories: one parent with one child, plus a hidden top-level one -----
export const categories = [
  {
    _id: 'cat1',
    name: 'Kitchen',
    slug: 'kitchen',
    description: 'Cook and serve',
    parent: null,
    sortOrder: 0,
    isActive: true,
    productCount: 2,
  },
  {
    _id: 'cat2',
    name: 'Mugs',
    slug: 'mugs',
    description: '',
    parent: { _id: 'cat1', name: 'Kitchen' }, // the admin list populates the parent
    sortOrder: 1,
    isActive: true,
    productCount: 1,
  },
  {
    _id: 'cat3',
    name: 'Old stock',
    slug: 'old-stock',
    parent: null,
    sortOrder: 5,
    isActive: false,
    productCount: 0,
  },
];

// ----- Products -----
export const products = [
  {
    _id: 'prod1',
    name: 'Ceramic Mug',
    slug: 'ceramic-mug',
    sku: 'HC-MUG-350',
    price: 1200,
    compareAtPrice: 1500,
    stock: 3, // low stock (≤ 5)
    sold: 40,
    isActive: true,
    isFeatured: true,
    category: { _id: 'cat2', name: 'Mugs' },
    images: [{ url: IMG, publicId: 'shopease/products/mug' }],
  },
  {
    _id: 'prod2',
    name: 'Steel Pan',
    slug: 'steel-pan',
    sku: 'HC-PAN-28',
    price: 4500,
    compareAtPrice: null,
    stock: 12, // warning level (≤ 15)
    sold: 8,
    isActive: true,
    isFeatured: false,
    category: { _id: 'cat1', name: 'Kitchen' },
    images: [{ url: IMG, publicId: 'shopease/products/pan' }],
  },
  {
    _id: 'prod3',
    name: 'Retired Kettle',
    slug: 'retired-kettle',
    sku: 'HC-KET-1',
    price: 3000,
    stock: 50,
    sold: 0,
    isActive: false,
    isFeatured: false,
    category: { _id: 'cat1', name: 'Kitchen' },
    images: [],
  },
];

// GET /admin/products/:id – the full product (category as an id, with stock history)
export const productDetail = {
  ...products[0],
  description: 'A sturdy 350 ml ceramic mug for tea and coffee.',
  brand: 'HomeCraft',
  category: 'cat2',
  specifications: [{ key: 'Material', value: 'Ceramic' }],
  stockHistory: [
    { change: 10, reason: 'Initial stock', at: '2026-10-01T10:00:00.000Z' },
    { change: -7, reason: 'Damaged in store', at: '2026-11-01T10:00:00.000Z' },
  ],
};

// ----- Orders -----
const address = {
  fullName: 'Ali Khan',
  phone: '03001234567',
  addressLine1: 'House 1, Street 2',
  city: 'Lahore',
  province: 'Punjab',
  postalCode: '54000',
};

const orderBase = {
  user: { _id: customer._id, name: customer.name, email: customer.email },
  paymentMethod: 'COD',
  paymentStatus: 'pending',
  itemsPrice: 2400,
  discountPrice: 0,
  shippingPrice: 200,
  totalPrice: 2600,
  shippingAddress: address,
  createdAt: '2026-11-10T09:00:00.000Z',
};

export const orders = [
  { ...orderBase, _id: 'ord1', orderNumber: 'SE-1001', status: 'pending' },
  {
    ...orderBase,
    _id: 'ord2',
    orderNumber: 'SE-1002',
    status: 'delivered',
    paymentStatus: 'paid',
  },
];

// GET /orders/:id for a pending order (the status form offers confirmed / cancelled)
export const orderDetail = {
  ...orders[0],
  items: [
    {
      product: 'prod1',
      name: 'Ceramic Mug',
      slug: 'ceramic-mug',
      sku: 'HC-MUG-350',
      image: IMG,
      price: 1200,
      quantity: 2,
      subtotal: 2400,
    },
  ],
  coupon: null,
  note: 'Please call before delivery',
  statusHistory: [
    {
      status: 'pending',
      at: '2026-11-10T09:00:00.000Z',
      changedBy: { name: customer.name, role: 'customer' },
    },
  ],
};

// ----- Customers -----
export const customers = [
  { ...customer, orderCount: 2, totalSpent: 5200 },
  {
    ...customer,
    _id: 'cust2',
    name: 'Sara Ahmed',
    email: 'sara@example.com',
    isEmailVerified: false,
    isActive: false,
    orderCount: 0,
    totalSpent: 0,
  },
];

export const customerDetail = { user: { ...customer, phone: '03001234567' }, orders };

// ----- Reviews -----
export const reviews = [
  {
    _id: 'rev1',
    product: { _id: 'prod1', name: 'Ceramic Mug', slug: 'ceramic-mug' },
    user: { _id: customer._id, name: customer.name },
    rating: 5,
    title: 'Lovely',
    comment: 'Keeps my tea warm for ages.',
    isVisible: true,
    createdAt: '2026-11-11T09:00:00.000Z',
  },
  {
    _id: 'rev2',
    product: null, // the product was deleted
    user: { _id: 'cust2', name: 'Sara Ahmed' },
    rating: 1,
    comment: 'Spam spam spam spam spam',
    isVisible: false,
    createdAt: '2026-11-12T09:00:00.000Z',
  },
];

// ----- Coupons (midday UTC dates: the same calendar day in every time zone) -----
export const coupons = [
  {
    _id: 'cpn1',
    code: 'WELCOME10',
    description: '10% off your first order',
    type: 'percentage',
    value: 10,
    maxDiscount: 500,
    minOrderAmount: 1000,
    usageLimit: 100,
    usedCount: 4,
    startsAt: '2026-01-01T12:00:00.000Z',
    expiresAt: '2026-12-31T12:00:00.000Z',
    isActive: true,
    state: 'active',
  },
  {
    _id: 'cpn2',
    code: 'FLAT500',
    type: 'fixed',
    value: 500,
    maxDiscount: null,
    minOrderAmount: 3000,
    usageLimit: null,
    usedCount: 0,
    startsAt: '2026-01-01T12:00:00.000Z',
    expiresAt: '2026-06-30T12:00:00.000Z',
    isActive: true,
    state: 'expired',
  },
];

// ----- Dashboard -----
export const stats = {
  revenue: 125000,
  totalOrders: 42,
  totalCustomers: 30,
  newCustomers: 5,
  totalProducts: 28,
  lowStockCount: 3,
  revenueSeries: [
    { date: '2026-11-15', revenue: 12000 },
    { date: '2026-11-16', revenue: 18000 },
  ],
  ordersByStatus: [
    { status: 'pending', count: 4 },
    { status: 'delivered', count: 30 },
  ],
  recentOrders: orders,
  topProducts: [{ _id: 'prod1', name: 'Ceramic Mug', image: IMG, sold: 40, revenue: 48000 }],
};

// ----- Sales report -----
export const salesReport = {
  totals: { revenue: 30000, orders: 12, itemsSold: 20, averageOrderValue: 2500 },
  rows: [
    { period: '2026-11-15', orders: 5, itemsSold: 8, revenue: 12000, averageOrderValue: 2400 },
    { period: '2026-11-16', orders: 7, itemsSold: 12, revenue: 18000, averageOrderValue: 2571 },
  ],
  byCategory: [{ category: 'Mugs', itemsSold: 20, revenue: 30000 }],
  topProducts: [{ _id: 'prod1', name: 'Ceramic Mug', sold: 20, revenue: 30000 }],
};
