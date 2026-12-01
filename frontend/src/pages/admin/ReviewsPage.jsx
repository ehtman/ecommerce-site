/**
 * src/pages/admin/ReviewsPage.jsx – review moderation: hide, show or delete reviews.
 *
 * WHAT: All reviews (visible and hidden) with rating/visibility filters. The eye button hides
 *       or shows a review; the bin deletes it after a confirmation.
 * WHY HIDE INSTEAD OF DELETE? Hiding is reversible (spam that turns out fine can come back).
 *       Either way the server recalculates the product's average rating.
 * WHERE: AdminLayout → THIS (/admin/reviews, lazy-loaded)
 */
import { useCallback, useState } from 'react';
import { Button as UIButton } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { adminApi } from '../../api/adminApi';
import useRequest from '../../hooks/useRequest';
import { formatDate } from '../../utils/format';
import { DataTable, LoadError, PageHeader } from '../../components/admin/AdminParts';
import RatingStars from '../../components/common/RatingStars';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import { ConfirmDialog } from '../../components/common/Modal';

export default function ReviewsPage() {
  const [filters, setFilters] = useState({ rating: '', visibility: '', page: 1 });
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const request = useCallback(
    () =>
      adminApi.reviews({
        rating: filters.rating || undefined,
        visibility: filters.visibility || undefined,
        page: filters.page,
      }),
    [filters],
  );
  const { data, meta, loading, error, reload } = useRequest(request);

  const change = (name, value) =>
    setFilters((f) => ({ ...f, [name]: value, page: name === 'page' ? value : 1 }));

  // Hiding a review also recalculates the product rating on the server
  const toggleVisibility = async (r) => {
    try {
      const res = await adminApi.setReviewVisibility(r._id, !r.isVisible);
      toast.success(res.message);
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await adminApi.deleteReview(deleting._id);
      toast.success('Review deleted');
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title="Reviews" />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:max-w-xl">
        <NativeSelect
          className="bg-white"
          value={filters.rating}
          onChange={(e) => change('rating', e.target.value)}
          aria-label="Rating"
        >
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((r) => (
            <option key={r} value={r}>
              {r} stars
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          className="bg-white"
          value={filters.visibility}
          onChange={(e) => change('visibility', e.target.value)}
          aria-label="Visibility"
        >
          <option value="">Visible and hidden</option>
          <option value="visible">Visible</option>
          <option value="hidden">Hidden</option>
        </NativeSelect>
      </div>
      {error && <LoadError message={error} onRetry={reload} />}
      <DataTable
        caption="Reviews"
        loading={loading}
        rows={data || []}
        emptyText="No reviews yet"
        columns={[
          {
            key: 'product',
            label: 'Product',
            render: (r) =>
              r.product ? (
                <Link to={`/product/${r.product.slug}`} className="link">
                  {r.product.name}
                </Link>
              ) : (
                '—' // the product was deleted
              ),
          },
          { key: 'user', label: 'Customer', render: (r) => r.user?.name },
          {
            key: 'rating',
            label: 'Rating',
            render: (r) => <RatingStars value={r.rating} size={14} />,
          },
          {
            key: 'comment',
            label: 'Review',
            render: (r) => (
              <p className="line-clamp-2 max-w-xs">
                {r.title && <b>{r.title}: </b>}
                {r.comment}
              </p>
            ),
          },
          { key: 'createdAt', label: 'Date', render: (r) => formatDate(r.createdAt) },
          {
            key: 'isVisible',
            label: 'Status',
            render: (r) => (
              <Badge color={r.isVisible ? 'green' : 'gray'}>
                {r.isVisible ? 'Visible' : 'Hidden'}
              </Badge>
            ),
          },
          {
            key: 'actions',
            label: 'Actions',
            render: (r) => (
              <div className="flex justify-end gap-1">
                <UIButton
                  type="button"
                  onClick={() => toggleVisibility(r)}
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground"
                  aria-label={`${r.isVisible ? 'Hide' : 'Show'} review by ${r.user?.name}`}
                >
                  {r.isVisible ? <EyeOff size={16} /> : <Eye size={16} />}
                </UIButton>
                <UIButton
                  type="button"
                  onClick={() => setDeleting(r)}
                  variant="ghost"
                  size="icon"
                  className="text-danger hover:bg-red-50 hover:text-danger"
                  aria-label={`Delete review by ${r.user?.name}`}
                >
                  <Trash2 size={16} />
                </UIButton>
              </div>
            ),
          },
        ]}
      />
      <Pagination page={meta.page} pages={meta.pages} onChange={(p) => change('page', p)} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
        title="Delete review?"
        message="This cannot be undone. The product rating will be recalculated."
        confirmText="Delete"
      />
    </div>
  );
}
