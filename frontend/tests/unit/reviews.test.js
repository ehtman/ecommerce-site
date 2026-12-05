/**
 * Unit tests for the review pieces that are not UI: the Zod schema and reviewApi.
 */
import { onTestFinished } from 'vitest';
import { reviewSchema } from '../../src/utils/validators';
import { setupStore } from '../../src/store';
import { setupInterceptors } from '../../src/api/axios';
import { reviewApi } from '../../src/api/productApi';
import { REVIEW_LIMITS } from '../../src/utils/constants';
import { resetReviewsDb } from '../msw/handlers/reviews';
import { REVIEW_PRODUCT_ID } from '../msw/fixtures/reviews';

// The first error message for a field, or undefined when the field is valid
const errorFor = (data, field) =>
  reviewSchema.safeParse(data).error?.issues.find((i) => i.path[0] === field)?.message;

const valid = { rating: 4, title: 'Nice', comment: 'Really good headphones.' };

describe('reviewSchema', () => {
  it('accepts a valid review, with or without a title', () => {
    expect(reviewSchema.safeParse(valid).success).toBe(true);
    expect(reviewSchema.safeParse({ ...valid, title: '' }).success).toBe(true);
    expect(reviewSchema.safeParse({ rating: 1, comment: valid.comment }).success).toBe(true);
  });

  it('needs a whole rating from 1 to 5', () => {
    expect(errorFor({ ...valid, rating: 0 }, 'rating')).toBe('Choose a rating');
    expect(errorFor({ ...valid, rating: 6 }, 'rating')).toBe('Rating must be 1–5');
    expect(errorFor({ ...valid, rating: 3.5 }, 'rating')).toBe('Choose a whole number of stars');
  });

  it('limits the title and the comment like the server', () => {
    const longTitle = 'x'.repeat(REVIEW_LIMITS.TITLE_MAX + 1);
    expect(errorFor({ ...valid, title: longTitle }, 'title')).toBe(
      'Title must be at most 80 characters',
    );
    // trimmed first: 9 real characters plus spaces is still too short
    expect(errorFor({ ...valid, comment: '   123456789   ' }, 'comment')).toBe(
      'Comment must be 10–1000 characters',
    );
    expect(errorFor({ ...valid, comment: 'x'.repeat(1001) }, 'comment')).toBe(
      'Comment must be 10–1000 characters',
    );
  });
});

describe('reviewApi', () => {
  // The real interceptors unwrap the envelope and shape errors, like in the app
  beforeEach(() => {
    resetReviewsDb();
    const store = setupStore();
    onTestFinished(setupInterceptors(store, () => {}));
  });

  it('lists a page of reviews with meta', async () => {
    const res = await reviewApi.list(REVIEW_PRODUCT_ID, { page: 2, limit: 5 });
    expect(res.data).toHaveLength(2);
    expect(res.meta).toEqual({ page: 2, limit: 5, total: 7, pages: 2 });
  });

  it('eligibility without a token is rejected with 401', async () => {
    await expect(reviewApi.eligibility(REVIEW_PRODUCT_ID)).rejects.toMatchObject({ status: 401 });
  });

  it('create without a customer token is rejected', async () => {
    await expect(reviewApi.create(REVIEW_PRODUCT_ID, valid)).rejects.toMatchObject({
      status: 403,
    });
  });
});
