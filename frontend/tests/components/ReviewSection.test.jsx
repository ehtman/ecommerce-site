/**
 * Tests for src/components/product/ReviewSection.jsx, rendered on the REAL product page
 * (/product/:slug), so the summary at the top really updates when the page reloads the product.
 *
 * The mock API (tests/msw/handlers/reviews.js) keeps reviews in memory and recalculates the
 * product's average, like the server. Each test starts from the same data (resetReviewsDb).
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';
import { resetReviewsDb, reviewsDb } from '../msw/handlers/reviews';
import { admin, customer, loggedInAs } from '../msw/fixtures';
import { REASONS, REVIEW_PRODUCT_ID, myReview, reviewProduct } from '../msw/fixtures/reviews';

const ROUTE = `/product/${reviewProduct.slug}`;

// Every request the app sends during one test, e.g. 'GET /products/…/reviews/eligibility'
function recordRequests() {
  const sent = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method !== 'OPTIONS')
      sent.push(`${request.method} ${new URL(request.url).pathname}`);
  });
  return sent;
}

const summary = () => screen.getByTestId('review-summary');
const reviewList = () => screen.findByRole('list', { name: 'Reviews' });
const openAs = (user) => renderApp(ROUTE, user ? { preloadedState: loggedInAs(user) } : {});

beforeEach(resetReviewsDb);
afterEach(() => server.events.removeAllListeners());

describe('ReviewSection – list and summary', () => {
  it('shows the average, the count and 5 newest reviews, then page 2', async () => {
    const { user } = openAs();
    const list = await reviewList();
    expect(summary()).toHaveTextContent('4.0 out of 5 · 7 reviews');
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(5);
    expect(items[0]).toHaveTextContent('Shopper 7'); // newest first
    expect(items[0]).toHaveTextContent('Verified buyer');
    expect(screen.queryByText('Shopper 2', { exact: false })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(await screen.findByText(/Shopper 2/)).toBeInTheDocument();
    expect(within(await reviewList()).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
  });

  it('says so when there are no reviews yet', async () => {
    reviewsDb.reviews = [];
    openAs();
    expect(await screen.findByText('No reviews yet.')).toBeInTheDocument();
    expect(summary()).toHaveTextContent('No ratings yet');
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
  });

  it('shows the error when the list cannot be loaded', async () => {
    server.use(
      http.get(url(`/products/${REVIEW_PRODUCT_ID}/reviews`), () => fail(500, 'Server error')),
    );
    openAs();
    expect(await screen.findByRole('alert')).toHaveTextContent('Server error');
  });

  it('discloses generated sample reviews and keeps them separate from the rating', async () => {
    reviewsDb.samples = [
      {
        _id: '66a00000000000000000beef',
        reviewerName: 'Demo Reviewer',
        rating: 5,
        title: 'Good quality so far',
        comment: 'This is generated sample content for previewing the product page.',
        createdAt: '2026-10-10T10:00:00.000Z',
      },
    ];
    openAs();

    const sampleList = await screen.findByRole('list', { name: 'Sample reviews' });
    expect(within(sampleList).getByText(/Demo Reviewer/)).toBeInTheDocument();
    expect(within(sampleList).getByText('Sample review')).toBeInTheDocument();
    expect(
      screen.getByText(/Generated preview content, not feedback from actual customers/),
    ).toBeInTheDocument();
    expect(within(sampleList).queryByText(/Verified buyer/)).not.toBeInTheDocument();
    expect(summary()).toHaveTextContent('4.0 out of 5 · 7 reviews');
  });

  it('explains that generated samples are present when there are no customer reviews', async () => {
    reviewsDb.reviews = [];
    reviewsDb.samples = [
      {
        _id: '66a00000000000000000beef',
        reviewerName: 'Demo Reviewer',
        rating: 5,
        title: 'Good quality so far',
        comment: 'This is generated sample content for previewing the product page.',
        createdAt: '2026-10-10T10:00:00.000Z',
      },
    ];
    openAs();

    expect(await screen.findByText(/No customer reviews yet/)).toBeInTheDocument();
    expect(summary()).toHaveTextContent('No customer ratings yet · 1 sample review below');
    expect(screen.getByText('Sample rating only')).toBeInTheDocument();
  });
});

describe('ReviewSection – who may write a review', () => {
  it('guest: invites to log in (back to this page) and never asks for eligibility', async () => {
    const sent = recordRequests();
    const { user } = openAs();
    await reviewList();
    expect(
      screen.getByText(/Customers who bought this product can review it after delivery/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Write a review' })).not.toBeInTheDocument();
    expect(sent.some((r) => r.endsWith('/eligibility'))).toBe(false);

    await user.click(screen.getByRole('link', { name: 'Log in to write a review' }));
    expect(currentPath()).toBe(`/login?redirect=${encodeURIComponent(ROUTE)}`);
  });

  it('admin: only customers can review (no eligibility request)', async () => {
    const sent = recordRequests();
    openAs(admin);
    await reviewList();
    expect(screen.getByText('Only customers can review products.')).toBeInTheDocument();
    expect(sent.some((r) => r.endsWith('/eligibility'))).toBe(false);
  });

  it('customer without a delivered order: shows the server reason, no form', async () => {
    reviewsDb.delivered = false;
    openAs(customer);
    expect(await screen.findByText(REASONS.notDelivered)).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Write a review' })).not.toBeInTheDocument();
  });

  it('customer who already reviewed: shows their review with Edit and Delete', async () => {
    reviewsDb.reviews.push({ ...myReview });
    openAs(customer);
    expect(await screen.findByText(REASONS.alreadyReviewed)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your review' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Write a review' })).not.toBeInTheDocument();
    // Their review in the public list is marked too
    const mine = within(await reviewList())
      .getByText(/Ali Khan/)
      .closest('li');
    expect(within(mine).getByText('Your review')).toBeInTheDocument();
  });

  it('shows an error when eligibility cannot be checked', async () => {
    server.use(
      http.get(url(`/products/${REVIEW_PRODUCT_ID}/reviews/eligibility`), () =>
        fail(500, 'Server error'),
      ),
    );
    openAs(customer);
    expect(
      await screen.findByText(/Could not check if you can review this product/),
    ).toBeInTheDocument();
  });
});

describe('ReviewSection – write a review', () => {
  it('validates on the client and sends nothing', async () => {
    const sent = recordRequests();
    const { user } = openAs(customer);
    const form = await screen.findByRole('form', { name: 'Write a review' });
    await user.type(within(form).getByLabelText('Your review'), 'Too short');
    await user.click(within(form).getByRole('button', { name: 'Submit review' }));

    expect(await within(form).findByText('Choose a rating')).toBeInTheDocument();
    expect(within(form).getByText('Comment must be 10–1000 characters')).toBeInTheDocument();
    expect(within(form).getByRole('radiogroup', { name: 'Your rating' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(sent.some((r) => r.startsWith('POST'))).toBe(false);
  });

  it('creates a review with the keyboard and updates the summary, list and side box', async () => {
    let body;
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST') body = await request.clone().json();
    });
    const { user } = openAs(customer);
    const form = await screen.findByRole('form', { name: 'Write a review' });
    expect(summary()).toHaveTextContent('4.0 out of 5 · 7 reviews');

    // Keyboard only: focus the first star, End = 5 stars
    within(form).getByRole('radio', { name: '1 star, Poor' }).focus();
    await user.keyboard('{End}');
    await user.type(within(form).getByLabelText('Title (optional)'), 'Amazing');
    await user.type(within(form).getByLabelText('Your review'), 'Crystal clear sound, very comfy.');
    await user.click(within(form).getByRole('button', { name: 'Submit review' }));

    expect(await screen.findByText('Thank you for your review')).toBeInTheDocument();
    expect(body).toEqual({
      rating: 5,
      title: 'Amazing',
      comment: 'Crystal clear sound, very comfy.',
    });
    // (28 + 5) / 8 = 4.125 → 4.1
    await waitFor(() => expect(summary()).toHaveTextContent('4.1 out of 5 · 8 reviews'));
    expect(await screen.findByRole('heading', { name: 'Your review' })).toBeInTheDocument();
    const items = within(await reviewList()).getAllByRole('listitem');
    await waitFor(() => expect(items[0]).toHaveTextContent('Amazing'));
  });

  it('409: someone already reviewed (other tab) → message and the side box refreshes', async () => {
    server.use(
      http.post(url(`/products/${REVIEW_PRODUCT_ID}/reviews`), () => {
        reviewsDb.reviews.push({ ...myReview }); // the review written "in another tab"
        return fail(409, 'You already reviewed this product');
      }),
    );
    const { user } = openAs(customer);
    const form = await screen.findByRole('form', { name: 'Write a review' });
    await user.click(within(form).getByRole('radio', { name: '3 stars, Good' }));
    await user.type(within(form).getByLabelText('Your review'), 'Decent enough for daily use.');
    await user.click(within(form).getByRole('button', { name: 'Submit review' }));

    // Once in the toast, once as the eligibility reason
    await waitFor(() =>
      expect(screen.getAllByText('You already reviewed this product')).toHaveLength(2),
    );
    expect(screen.getByRole('heading', { name: 'Your review' })).toBeInTheDocument();
  });

  it('shows server field errors under the matching input', async () => {
    server.use(
      http.post(url(`/products/${REVIEW_PRODUCT_ID}/reviews`), () =>
        fail(400, 'Validation failed', [
          { field: 'comment', message: 'Comment must be 10–1000 characters' },
        ]),
      ),
    );
    const { user } = openAs(customer);
    const form = await screen.findByRole('form', { name: 'Write a review' });
    await user.click(within(form).getByRole('radio', { name: '2 stars, Fair' }));
    await user.type(within(form).getByLabelText('Your review'), 'Valid on the client side.');
    await user.click(within(form).getByRole('button', { name: 'Submit review' }));
    expect(await screen.findByText('Validation failed')).toBeInTheDocument();
    expect(within(form).getByLabelText('Your review')).toHaveAccessibleDescription(
      'Comment must be 10–1000 characters',
    );
  });
});

describe('ReviewSection – edit and delete my review', () => {
  beforeEach(() => {
    reviewsDb.reviews.push({ ...myReview }); // (28 + 4) / 8 = 4.0
  });

  it('edits the review (form prefilled, keyboard rating) and the summary updates', async () => {
    const { user } = openAs(customer);
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    const form = screen.getByRole('form', { name: 'Edit your review' });
    expect(within(form).getByLabelText('Title (optional)')).toHaveValue(myReview.title);
    expect(within(form).getByLabelText('Your review')).toHaveValue(myReview.comment);
    const four = within(form).getByRole('radio', { name: '4 stars, Very good' });
    expect(four).toHaveAttribute('aria-checked', 'true');

    four.focus();
    await user.keyboard('{ArrowRight}'); // 4 → 5
    await user.clear(within(form).getByLabelText('Title (optional)'));
    await user.type(within(form).getByLabelText('Title (optional)'), 'Even better now');
    await user.click(within(form).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Review updated')).toBeInTheDocument();
    // (28 + 5) / 8 = 4.1
    await waitFor(() => expect(summary()).toHaveTextContent('4.1 out of 5 · 8 reviews'));
    expect(await screen.findAllByText('Even better now')).not.toHaveLength(0);
    expect(screen.queryByRole('form', { name: 'Edit your review' })).not.toBeInTheDocument();
  });

  it('can cancel editing', async () => {
    const { user } = openAs(customer);
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('form', { name: 'Edit your review' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
  });

  it('shows the error when saving fails (e.g. 404)', async () => {
    server.use(http.put(url(`/reviews/${myReview._id}`), () => fail(404, 'Review not found')));
    const { user } = openAs(customer);
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Review not found')).toBeInTheDocument();
    expect(screen.getByRole('form', { name: 'Edit your review' })).toBeInTheDocument();
  });

  it('deletes after confirming: summary goes back and the form returns', async () => {
    const { user } = openAs(customer);
    await waitFor(() => expect(summary()).toHaveTextContent('8 reviews'));
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete your review?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete review' }));

    expect(await screen.findByText('Review deleted')).toBeInTheDocument();
    await waitFor(() => expect(summary()).toHaveTextContent('4.0 out of 5 · 7 reviews'));
    expect(await screen.findByRole('form', { name: 'Write a review' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the review and shows the error when deleting fails', async () => {
    server.use(http.delete(url(`/reviews/${myReview._id}`), () => fail(500, 'Server error')));
    const { user } = openAs(customer);
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Delete review' }));
    expect(await screen.findByText('Server error')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Delete your review?' })).toBeInTheDocument();
    // "Back" closes the dialog without deleting
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your review' })).toBeInTheDocument();
  });
});
