/**
 * tests/msw/fixtures/reviews.js – fake data for the reviews module (branch 16).
 *
 * WHAT: One product to review and seven reviews written by OTHER customers, shaped like the
 *       real API (GET /products/:slug and GET /products/:id/reviews with `user` populated).
 * WHY 7? With 5 per page that is exactly 2 pages, so the pagination can be tested.
 * USED BY: tests/msw/handlers/reviews.js and the review tests.
 */
import { customer } from '../fixtures';

// 24 hex characters, like a real MongoDB ObjectId (the server checks the format)
export const REVIEW_PRODUCT_ID = '66a0000000000000000000a1';

export const reviewProduct = {
  _id: REVIEW_PRODUCT_ID,
  name: 'Noise Cancelling Headphones',
  slug: 'noise-cancelling-headphones',
  brand: 'SoundMax',
  description: 'Over-ear headphones with 30 hours of battery.',
  price: 12999,
  compareAtPrice: 15999,
  stock: 12,
  images: [],
  category: { _id: '66a0000000000000000000c1', name: 'Audio', slug: 'audio' },
  isActive: true,
  // ratingAverage / ratingCount are CALCULATED by the mock from the reviews (like the server)
};

// Builds one review by another customer. `n` makes ids, names and dates unique.
const otherReview = (n, rating, title) => ({
  _id: `66a00000000000000000b00${n}`,
  product: REVIEW_PRODUCT_ID,
  user: { _id: `66a00000000000000000d00${n}`, name: `Shopper ${n}` },
  rating,
  title,
  comment: `Review number ${n}: works well and arrived quickly.`,
  isVisible: true,
  // newer reviews have a bigger n (the list is sorted newest first)
  createdAt: `2026-10-0${n}T10:00:00.000Z`,
  updatedAt: `2026-10-0${n}T10:00:00.000Z`,
});

// Ratings 5,4,5,3,4,5,2 → average 28 / 7 = 4.0
export const otherReviews = [
  otherReview(1, 5, 'Love them'),
  otherReview(2, 4, 'Very comfy'),
  otherReview(3, 5, ''),
  otherReview(4, 3, 'Okay'),
  otherReview(5, 4, 'Good bass'),
  otherReview(6, 5, 'Best buy'),
  otherReview(7, 2, 'Too tight'),
];

// The logged-in customer's own review (seeded when a test starts with "already reviewed")
export const myReview = {
  _id: '66a00000000000000000e001',
  product: REVIEW_PRODUCT_ID,
  user: { _id: customer._id, name: customer.name },
  rating: 4,
  title: 'Solid pair',
  comment: 'Great sound for the price, a bit heavy.',
  isVisible: true,
  createdAt: '2026-11-01T10:00:00.000Z',
  updatedAt: '2026-11-01T10:00:00.000Z',
};

// The exact messages the real server sends (review.service.js)
export const REASONS = {
  notCustomer: 'Only customers can review',
  alreadyReviewed: 'You already reviewed this product',
  notDelivered: 'You can review this product after it is delivered to you',
};
