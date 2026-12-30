/**
 * tests/msw/handlers/reviews.js – the MOCK review API (branch 16).
 *
 * WHAT: GET /products/:slug (only for our review product), the review list, eligibility,
 *       create, update and delete. Like the real server, the mock keeps a small in-memory
 *       "database" and recalculates the product's ratingAverage / ratingCount after changes,
 *       so tests can check that the summary at the top updates.
 * RESET: call resetReviewsDb() in beforeEach – MSW's resetHandlers() does not reset our data.
 * WHY NOT url() FROM ../handlers? handlers.js imports THIS file. Calling its helpers at the
 *       top level here would read them before they exist (a circular import). So we build
 *       URLs from API_URL and only call ok()/fail() INSIDE resolvers, when all is loaded.
 */
import { http, HttpResponse } from 'msw';
import { API_URL } from '../../../src/utils/constants';
import { CLIENT_ORIGIN, ok, fail } from '../handlers';
import { ADMIN_TOKEN, CUSTOMER_TOKEN, customer } from '../fixtures';
import { REASONS, REVIEW_PRODUCT_ID, otherReviews, reviewProduct } from '../fixtures/reviews';

// The "database": all reviews + "was the product delivered to our customer?"
export const reviewsDb = { reviews: [], samples: [], delivered: true };

export function resetReviewsDb() {
  reviewsDb.reviews = otherReviews.map((r) => ({ ...r })); // copies: tests never change fixtures
  reviewsDb.samples = [];
  reviewsDb.delivered = true;
}
resetReviewsDb();

// Who sent this request? (the same idea as `protect` on the server)
const roleOf = (request) => {
  const header = request.headers.get('authorization');
  if (header === `Bearer ${CUSTOMER_TOKEN}`) return 'customer';
  if (header === `Bearer ${ADMIN_TOKEN}`) return 'admin';
  return null;
};

// The logged-in customer's review, if they wrote one
const mine = () => reviewsDb.reviews.find((r) => r.user._id === customer._id);

// Like the model's calcProductRating: the average rounded to 1 decimal + the count
const productWithRating = () => {
  const { reviews } = reviewsDb;
  const sum = reviews.reduce((total, r) => total + r.rating, 0);
  const sampleSum = reviewsDb.samples.reduce((total, r) => total + r.rating, 0);
  return {
    ...reviewProduct,
    ratingAverage: reviews.length ? Math.round((sum / reviews.length) * 10) / 10 : 0,
    ratingCount: reviews.length,
    sampleRatingAverage: reviewsDb.samples.length
      ? Math.round((sampleSum / reviewsDb.samples.length) * 10) / 10
      : 0,
    sampleRatingCount: reviewsDb.samples.length,
  };
};

// A list answer: { success, message, data, meta } (ok() has no `meta`)
const okList = (message, data, meta) =>
  HttpResponse.json(
    { success: true, message, data, meta },
    { headers: { 'Access-Control-Allow-Origin': CLIENT_ORIGIN } },
  );

const eligibilityOk = (data) => ok('Eligibility checked', data);

export const reviewHandlers = [
  // Product page data. Any other slug falls through (undefined) to later handlers.
  http.get(`${API_URL}/products/:slug`, ({ params }) => {
    if (params.slug !== reviewProduct.slug) return undefined;
    return ok('Product fetched', productWithRating());
  }),

  http.get(`${API_URL}/products/:id/reviews`, ({ request, params }) => {
    if (params.id !== REVIEW_PRODUCT_ID) return fail(404, 'Product not found');
    const query = new URL(request.url).searchParams;
    const page = Number(query.get('page')) || 1;
    const limit = Number(query.get('limit')) || 5;
    // newest first, like the server's sort({ createdAt: -1 })
    const sorted = [...reviewsDb.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const total = sorted.length;
    return okList('Reviews fetched', sorted.slice((page - 1) * limit, page * limit), {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    });
  }),

  http.get(`${API_URL}/products/:id/sample-reviews`, ({ params }) => {
    if (params.id !== REVIEW_PRODUCT_ID) return fail(404, 'Product not found');
    return ok('Sample reviews fetched', reviewsDb.samples);
  }),

  http.get(`${API_URL}/products/:id/reviews/eligibility`, ({ request }) => {
    const role = roleOf(request);
    if (!role) return fail(401, 'Not authorized, no token');
    if (role !== 'customer')
      return eligibilityOk({ canReview: false, reason: REASONS.notCustomer });
    const review = mine();
    if (review) {
      // The server sends the review with `user` as a plain id (not populated)
      return eligibilityOk({
        canReview: false,
        reason: REASONS.alreadyReviewed,
        review: { ...review, user: review.user._id },
      });
    }
    if (!reviewsDb.delivered)
      return eligibilityOk({ canReview: false, reason: REASONS.notDelivered });
    return eligibilityOk({ canReview: true });
  }),

  http.post(`${API_URL}/products/:id/reviews`, async ({ request }) => {
    if (roleOf(request) !== 'customer') return fail(403, 'You do not have permission');
    if (!reviewsDb.delivered)
      return fail(403, 'You can only review products from your delivered orders');
    if (mine()) return fail(409, 'You already reviewed this product');
    const { rating, title, comment } = await request.json();
    const review = {
      _id: '66a00000000000000000e999',
      product: REVIEW_PRODUCT_ID,
      user: { _id: customer._id, name: customer.name },
      rating,
      title,
      comment,
      isVisible: true,
      createdAt: '2026-11-17T10:00:00.000Z',
      updatedAt: '2026-11-17T10:00:00.000Z',
    };
    reviewsDb.reviews.push(review);
    return ok('Thank you for your review', { ...review, user: customer._id }, 201);
  }),

  http.put(`${API_URL}/reviews/:id`, async ({ request, params }) => {
    if (roleOf(request) !== 'customer') return fail(403, 'You do not have permission');
    const review = mine();
    if (!review || review._id !== params.id) return fail(404, 'Review not found');
    Object.assign(review, await request.json());
    return ok('Review updated', { ...review, user: customer._id });
  }),

  http.delete(`${API_URL}/reviews/:id`, ({ request, params }) => {
    if (!roleOf(request)) return fail(401, 'Not authorized, no token');
    const review = mine();
    if (!review || review._id !== params.id) return fail(404, 'Review not found');
    reviewsDb.reviews = reviewsDb.reviews.filter((r) => r !== review);
    return ok('Review deleted');
  }),
];
