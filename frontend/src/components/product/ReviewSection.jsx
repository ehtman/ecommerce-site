/**
 * src/components/product/ReviewSection.jsx – "Customer reviews" under a product.
 *
 * WHAT: 1) a summary (average stars + how many reviews),
 *       2) the review list, newest first, 5 per page,
 *       3) a side box that depends on WHO is looking and what the SERVER says they may do:
 *          guest → "log in", admin → "only customers", customer → ask the server
 *          (GET /products/:id/reviews/eligibility) and show the write form, the reason why
 *          not, or their own review with Edit / Delete.
 * WHY ASK THE SERVER? Only the server knows if this customer has a DELIVERED order with this
 *       product and whether they already reviewed it (business rule BR-07). The client never
 *       guesses: it shows what the server allows, and the server checks again on every write.
 * WHERE: pages/public/ProductDetailPage.jsx → <ReviewSection product onRatingChange />
 *        `onRatingChange` lets the page reload the product, because the server recalculates
 *        ratingAverage / ratingCount after every create, edit and delete.
 * WHY NO REDUX? Reviews are only shown here. API → local useState is enough.
 * SEE: docs/modules/16-reviews.md, docs/concepts/17-accessible-inputs-and-server-eligibility.md
 */
import { useEffect, useId, useState } from 'react';
import { cn } from 'cn';
import { Card } from '@/components/ui/card';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { MessageSquare, Pencil, Trash2 } from 'lucide-react';
import { reviewApi } from '../../api/productApi';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { reviewSchema } from '../../utils/validators';
import { applyServerErrors, formatDate } from '../../utils/format';
import { REVIEW_LIMITS, REVIEWS_PER_PAGE, ROLES } from '../../utils/constants';
import RatingStars from '../common/RatingStars';
import Pagination from '../common/Pagination';
import Input, { Textarea } from '../common/Input';
import Button from '../common/Button';
import Badge from '../common/Badge';
import Skeleton from '../common/Skeleton';
import { ConfirmDialog } from '../common/Modal';
import { CUSTOMER_ACCOUNTS_ENABLED } from '../../config/features';

// ---------------------------------------------------------------------------------------------
// ReviewForm – the same form for "write a review" and "edit my review".
// `onSave(values)` is given by the parent and THROWS on an API error; this form then shows
// the server's field errors under the inputs and the message in a toast.
// ---------------------------------------------------------------------------------------------
function ReviewForm({ title, initial, submitText, onSave, onCancel }) {
  const ratingErrorId = useId(); // the rating's error <p> id, so the stars can point at it
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(reviewSchema),
    // rating 0 = "no star chosen yet" (Zod says "Choose a rating" if the user forgets)
    defaultValues: {
      rating: initial?.rating ?? 0,
      title: initial?.title ?? '',
      comment: initial?.comment ?? '',
    },
  });

  const onSubmit = async (values) => {
    try {
      await onSave(values);
    } catch (err) {
      applyServerErrors(err, setError); // e.g. { field: 'comment', message: '…' } → under the textarea
      toast.error(err.message);
    }
  };

  return (
    // aria-label names the form, so screen-reader users can jump to "Write a review, form"
    <Card asChild className="gap-4 p-4">
      <form onSubmit={handleSubmit(onSubmit)} aria-label={title} noValidate>
        <h3>{title}</h3>
        <div>
          {/* Controller = the bridge between React Hook Form and a CUSTOM input that is not a
            plain <input> (our stars). It hands us value + onChange for the field. */}
          <Controller
            name="rating"
            control={control}
            render={({ field }) => (
              <RatingStars
                value={field.value}
                onChange={field.onChange}
                label="Your rating"
                error={errors.rating?.message}
                errorId={ratingErrorId}
                disabled={isSubmitting}
              />
            )}
          />
          {errors.rating && (
            <p id={ratingErrorId} className="mt-1 text-xs text-danger">
              {errors.rating.message}
            </p>
          )}
        </div>
        <Input
          label="Title (optional)"
          id={`${ratingErrorId}-title`} // unique ids: the create and edit forms never share one
          maxLength={REVIEW_LIMITS.TITLE_MAX} // the browser stops typing at the server's limit
          error={errors.title?.message}
          {...register('title')}
        />
        <Textarea
          label="Your review"
          id={`${ratingErrorId}-comment`}
          hint={`${REVIEW_LIMITS.COMMENT_MIN}–${REVIEW_LIMITS.COMMENT_MAX} characters`}
          error={errors.comment?.message}
          {...register('comment')}
        />
        <div className="flex gap-2">
          <Button type="submit" loading={isSubmitting}>
            {submitText}
          </Button>
          {onCancel && (
            <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}

// A short note in a card ("log in to review", "only customers can review"…)
function SideNote({ className, ...props }) {
  return (
    <Card asChild className={cn('gap-0 p-4 text-sm text-muted-foreground', className)}>
      <p {...props} />
    </Card>
  );
}

// ---------------------------------------------------------------------------------------------
// One review in the list (and the "Your review" card)
// ---------------------------------------------------------------------------------------------
function ReviewItem({ review, mine, sample = false }) {
  const reviewerName = sample ? review.reviewerName : review.user?.name || 'Customer';
  return (
    <Card asChild className="gap-0 p-4">
      <article>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <RatingStars value={review.rating} size={14} />
          <span className="text-xs text-gray-500">{formatDate(review.createdAt)}</span>
        </div>
        {review.title && <p className="mt-2 font-semibold">{review.title}</p>}
        <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-gray-700">
          {review.comment}
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500">
          <span>
            — {reviewerName} · {sample ? 'Sample content, not customer feedback' : 'Verified buyer'}
          </span>
          {sample && <Badge color="gray">Sample review</Badge>}
          {mine && <Badge color="blue">Your review</Badge>}
        </p>
      </article>
    </Card>
  );
}

// ---------------------------------------------------------------------------------------------
export default function ReviewSection({ product, onRatingChange }) {
  const user = useSelector(selectCurrentUser);
  const location = useLocation();
  const isCustomer = user?.role === ROLES.CUSTOMER;
  const productId = product._id;

  const [page, setPage] = useState(1);
  // `version` goes up after every create/edit/delete: a change of version = "fetch again"
  const [version, setVersion] = useState(0);

  /*
   * "Loading" without a setState inside the effect: each response is stored TOGETHER WITH
   * the key (product + page + version) it belongs to. When the key we want differs from the
   * key we have, the data is stale → we are loading. This also ignores late answers for an
   * old page (no flicker when clicking quickly through pages).
   */
  const listKey = `${productId}:${page}:${version}`;
  const [list, setList] = useState({ key: null, reviews: [], meta: null, error: '' });
  const listLoading = list.key !== listKey;

  const [sampleReviews, setSampleReviews] = useState({ productId: null, reviews: [], error: '' });
  const sampleReviewsLoading = sampleReviews.productId !== productId;

  useEffect(() => {
    let ignore = false; // set by the clean-up when a newer request replaces this one
    reviewApi
      .list(productId, { page, limit: REVIEWS_PER_PAGE })
      .then((res) => {
        if (!ignore) setList({ key: listKey, reviews: res.data, meta: res.meta, error: '' });
      })
      .catch((err) => {
        if (!ignore) setList({ key: listKey, reviews: [], meta: null, error: err.message });
      });
    return () => {
      ignore = true;
    };
  }, [productId, page, listKey]);

  useEffect(() => {
    let ignore = false;
    reviewApi
      .sampleList(productId)
      .then((res) => {
        if (!ignore) setSampleReviews({ productId, reviews: res.data, error: '' });
      })
      .catch((err) => {
        if (!ignore) setSampleReviews({ productId, reviews: [], error: err.message });
      });
    return () => {
      ignore = true;
    };
  }, [productId]);

  // Eligibility: only customers ask (guests have no token, admins can never review)
  const eligibilityKey = isCustomer ? `${productId}:${user._id}:${version}` : null;
  const [eligibility, setEligibility] = useState({ key: null, data: null, error: '' });
  const eligibilityLoading = Boolean(eligibilityKey) && eligibility.key !== eligibilityKey;

  useEffect(() => {
    if (!eligibilityKey) return undefined; // nothing to ask
    let ignore = false;
    reviewApi
      .eligibility(productId)
      .then((res) => {
        if (!ignore) setEligibility({ key: eligibilityKey, data: res.data, error: '' });
      })
      .catch((err) => {
        if (!ignore) setEligibility({ key: eligibilityKey, data: null, error: err.message });
      });
    return () => {
      ignore = true;
    };
  }, [productId, eligibilityKey]);

  const [editing, setEditing] = useState(false); // is "my review" shown as an edit form?
  const [confirmOpen, setConfirmOpen] = useState(false); // the "Delete review?" dialog
  const [deleting, setDeleting] = useState(false);

  // After any change: back to page 1 (a new review is the newest), fetch list + eligibility
  // again, and let the page reload the product so the average and count are fresh.
  const refreshAll = () => {
    setPage(1);
    setVersion((v) => v + 1);
    // The page's reload may return a Promise; a failed reload must not crash anything (the
    // old summary simply stays), so we catch it here once for every caller.
    Promise.resolve(onRatingChange?.()).catch(() => {});
  };

  const handleCreate = async (values) => {
    try {
      const res = await reviewApi.create(productId, values);
      toast.success(res.message); // "Thank you for your review"
      refreshAll();
    } catch (err) {
      // 409 (already reviewed, e.g. in another tab) or 403 (not delivered): our eligibility
      // answer is out of date. Ask again so the box shows the truth, then let the form
      // show the message.
      if (err.status === 409 || err.status === 403) setVersion((v) => v + 1);
      throw err;
    }
  };

  const myReview = eligibility.data?.review; // the server sends it with "already reviewed"

  const handleUpdate = async (values) => {
    const res = await reviewApi.update(myReview._id, values); // errors go to the form
    toast.success(res.message); // "Review updated"
    setEditing(false);
    refreshAll();
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await reviewApi.remove(myReview._id);
      toast.success(res.message); // "Review deleted"
      setConfirmOpen(false);
      refreshAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  // ----- The side box: what may THIS visitor do? -----
  let sideBox;
  if (!user) {
    if (CUSTOMER_ACCOUNTS_ENABLED) {
      const redirect = encodeURIComponent(location.pathname + location.search);
      sideBox = (
        <SideNote>
          Customers who bought this product can review it after delivery.{' '}
          <Link to={`/login?redirect=${redirect}`} className="link">
            Log in to write a review
          </Link>
        </SideNote>
      );
    } else {
      sideBox = <SideNote>Customer accounts are temporarily paused.</SideNote>;
    }
  } else if (!isCustomer) {
    sideBox = <SideNote>Only customers can review products.</SideNote>;
  } else if (eligibilityLoading) {
    sideBox = <Skeleton className="h-40" />;
  } else if (eligibility.error) {
    sideBox = (
      <SideNote className="text-danger" role="alert">
        Could not check if you can review this product. {eligibility.error}
      </SideNote>
    );
  } else if (eligibility.data?.canReview) {
    sideBox = (
      <ReviewForm title="Write a review" submitText="Submit review" onSave={handleCreate} />
    );
  } else if (myReview && editing) {
    sideBox = (
      <ReviewForm
        title="Edit your review"
        initial={myReview}
        submitText="Save changes"
        onSave={handleUpdate}
        onCancel={() => setEditing(false)}
      />
    );
  } else if (myReview) {
    sideBox = (
      <div className="space-y-3">
        <h3>Your review</h3>
        <p className="text-sm text-gray-600">{eligibility.data.reason}</p>
        <ReviewItem review={{ ...myReview, user }} mine />
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setEditing(true)}>
            <Pencil size={16} aria-hidden="true" /> Edit
          </Button>
          <Button variant="secondary" onClick={() => setConfirmOpen(true)}>
            <Trash2 size={16} aria-hidden="true" /> Delete
          </Button>
        </div>
      </div>
    );
  } else {
    // e.g. "You can review this product after it is delivered to you"
    sideBox = <SideNote>{eligibility.data?.reason}</SideNote>;
  }

  const average = product.ratingAverage ?? 0;
  const count = product.ratingCount ?? 0;
  const sampleCount = product.sampleRatingCount ?? 0;
  const sampleAverage = product.sampleRatingAverage ?? 0;

  return (
    <section className="mt-12" aria-labelledby="reviews-heading">
      <h2 id="reviews-heading" className="mb-1">
        Customer reviews
      </h2>
      {/* The summary comes from the PRODUCT (the server keeps it in sync after each change) */}
      <div className="mb-6 flex items-center gap-2" data-testid="review-summary">
        <RatingStars value={average} size={20} />
        <span className="text-sm text-gray-600">
          {count === 0
            ? sampleCount > 0
              ? `No customer ratings yet · ${sampleCount} sample ${
                  sampleCount === 1 ? 'review' : 'reviews'
                } below`
              : 'No ratings yet'
            : `${average.toFixed(1)} out of 5 · ${count} review${count === 1 ? '' : 's'}`}
        </span>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {/* aria-busy tells screen readers "this part is updating, wait before reading it" */}
          <div aria-busy={listLoading}>
            {listLoading && list.key === null ? (
              <div className="space-y-4">
                <Skeleton className="h-24" />
                <Skeleton className="h-24" />
              </div>
            ) : list.error ? (
              <p className="text-sm text-danger" role="alert">
                {list.error}
              </p>
            ) : list.reviews.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-gray-500">
                <MessageSquare size={16} aria-hidden="true" />{' '}
                {sampleCount > 0
                  ? 'No customer reviews yet. Generated sample reviews are listed separately below.'
                  : 'No reviews yet.'}
              </p>
            ) : (
              <ul className="space-y-4" aria-label="Reviews">
                {list.reviews.map((r) => (
                  <li key={r._id}>
                    <ReviewItem review={r} mine={Boolean(user) && r.user?._id === user._id} />
                  </li>
                ))}
              </ul>
            )}
            <Pagination
              page={list.meta?.page ?? page}
              pages={list.meta?.pages}
              onChange={setPage}
            />
          </div>

          {sampleReviews.error ? (
            <p className="text-sm text-danger" role="alert">
              Could not load sample reviews. {sampleReviews.error}
            </p>
          ) : sampleReviewsLoading ? (
            <div className="space-y-3" aria-label="Loading sample reviews">
              <Skeleton className="h-24" />
            </div>
          ) : sampleReviews.reviews.length > 0 ? (
            <section aria-labelledby="sample-reviews-heading" className="space-y-3">
              <div>
                <h3 id="sample-reviews-heading">Sample reviews</h3>
                <p className="text-sm text-muted-foreground">
                  Generated preview content, not feedback from actual customers. These examples are
                  excluded from the product rating.
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <RatingStars value={sampleAverage} count={sampleCount} size={16} />
                  <span className="text-xs text-muted-foreground">Sample rating only</span>
                </div>
              </div>
              <ul className="space-y-4" aria-label="Sample reviews">
                {sampleReviews.reviews.map((review) => (
                  <li key={review._id}>
                    <ReviewItem review={review} sample />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <div>{sideBox}</div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete your review?"
        message="Your rating and comment will be removed from this product."
        confirmText="Delete review"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setConfirmOpen(false)}
      />
    </section>
  );
}
