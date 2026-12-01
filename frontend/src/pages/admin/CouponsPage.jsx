/**
 * src/pages/admin/CouponsPage.jsx – discount codes: list, create, edit, delete.
 *
 * WHAT: A table of coupons with their discount, minimum order, usage and validity, plus a
 *       computed status from the server (active, scheduled, expired, used-up, disabled).
 *       Add/edit happens in a Modal form; delete asks first.
 * FORM DETAILS: the "Max discount" field only makes sense for a percentage coupon, so it
 *       appears only then (useWatch re-renders the form when the type changes).
 *       Empty optional numbers are sent as null, which the server reads as "no limit".
 * WHERE: AdminLayout → THIS (/admin/coupons, lazy-loaded). Customers use the codes at checkout.
 */
import { useCallback, useState } from 'react';
import { Button as UIButton } from '@/components/ui/button';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../api/adminApi';
import useRequest from '../../hooks/useRequest';
import { couponSchema } from '../../utils/validators';
import { applyServerErrors, formatDate, formatPrice } from '../../utils/format';
import { DataTable, LoadError, PageHeader } from '../../components/admin/AdminParts';
import Modal, { ConfirmDialog } from '../../components/common/Modal';
import Input, { Checkbox, Select } from '../../components/common/Input';
import Button from '../../components/common/Button';
import { StatusBadge } from '../../components/common/Badge';

// A date from the API ("2026-12-31T23:59:59Z") → the "YYYY-MM-DD" text <input type="date"> needs
const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

// "10% (max Rs 500)" or "Rs 500"
const discountText = (c) =>
  c.type === 'percentage'
    ? `${c.value}%${c.maxDiscount ? ` (max ${formatPrice(c.maxDiscount)})` : ''}`
    : formatPrice(c.value);

function CouponForm({ coupon, onSaved, onCancel }) {
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      code: coupon?.code || '',
      description: coupon?.description || '',
      type: coupon?.type || 'percentage',
      value: coupon?.value ?? '',
      maxDiscount: coupon?.maxDiscount ?? '',
      minOrderAmount: coupon?.minOrderAmount ?? 0,
      usageLimit: coupon?.usageLimit ?? '',
      startsAt: toDateInput(coupon?.startsAt) || toDateInput(new Date()), // new coupon: today
      expiresAt: toDateInput(coupon?.expiresAt),
      isActive: coupon?.isActive ?? true,
    },
  });
  // useWatch re-renders this form when "type" changes (to show/hide Max discount)
  const type = useWatch({ control, name: 'type' });

  const onSubmit = async (values) => {
    // Empty optional numbers are sent as null (= no limit)
    const body = {
      ...values,
      maxDiscount:
        values.type === 'percentage' && values.maxDiscount !== '' ? values.maxDiscount : null,
      usageLimit: values.usageLimit === '' ? null : values.usageLimit,
      // A coupon "expiring on 31 Dec" should still work ON 31 Dec: valid until the end of the day
      expiresAt: `${values.expiresAt}T23:59:59`,
    };
    try {
      const res = coupon
        ? await adminApi.updateCoupon(coupon._id, body)
        : await adminApi.createCoupon(body);
      toast.success(res.message);
      onSaved();
    } catch (err) {
      applyServerErrors(err, setError); // e.g. 409 "Coupon code already exists" under Code
      toast.error(err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Input
        label="Code"
        placeholder="SUMMER20"
        error={errors.code?.message}
        {...register('code')}
      />
      <Select label="Type" error={errors.type?.message} {...register('type')}>
        <option value="percentage">Percentage (%)</option>
        <option value="fixed">Fixed amount (Rs)</option>
      </Select>
      <div className="sm:col-span-2">
        <Input
          label="Description (optional)"
          error={errors.description?.message}
          {...register('description')}
        />
      </div>
      <Input
        label={type === 'percentage' ? 'Percent off (1–90)' : 'Amount off (Rs)'}
        type="number"
        error={errors.value?.message}
        {...register('value')}
      />
      {type === 'percentage' ? (
        <Input
          label="Max discount (Rs, optional)"
          type="number"
          error={errors.maxDiscount?.message}
          {...register('maxDiscount')}
        />
      ) : (
        <div /> // keeps the grid aligned
      )}
      <Input
        label="Minimum order (Rs)"
        type="number"
        error={errors.minOrderAmount?.message}
        {...register('minOrderAmount')}
      />
      <Input
        label="Usage limit (optional)"
        type="number"
        hint="Leave empty for unlimited"
        error={errors.usageLimit?.message}
        {...register('usageLimit')}
      />
      <Input
        label="Starts on"
        type="date"
        error={errors.startsAt?.message}
        {...register('startsAt')}
      />
      <Input
        label="Expires on"
        type="date"
        error={errors.expiresAt?.message}
        {...register('expiresAt')}
      />
      <div className="sm:col-span-2">
        <Checkbox label="Active" {...register('isActive')} />
      </div>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Save coupon
        </Button>
      </div>
    </form>
  );
}

export default function CouponsPage() {
  const request = useCallback(() => adminApi.coupons(), []);
  const { data, loading, error, reload } = useRequest(request);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, a coupon = edit
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      const res = await adminApi.deleteCoupon(deleting._id);
      toast.success(res.message); // "Coupon deleted" or "…deactivated (already used)"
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
      <PageHeader title="Coupons">
        <Button onClick={() => setEditing({})}>
          <Plus size={16} aria-hidden="true" /> Add coupon
        </Button>
      </PageHeader>
      {error && <LoadError message={error} onRetry={reload} />}
      <DataTable
        caption="Coupons"
        loading={loading}
        rows={data || []}
        emptyText="No coupons yet"
        columns={[
          {
            key: 'code',
            label: 'Code',
            render: (c) => <span className="font-mono font-semibold">{c.code}</span>,
          },
          { key: 'value', label: 'Discount', render: discountText },
          {
            key: 'minOrderAmount',
            label: 'Min order',
            render: (c) => formatPrice(c.minOrderAmount),
          },
          {
            key: 'usage',
            label: 'Used',
            render: (c) => `${c.usedCount}${c.usageLimit ? ` / ${c.usageLimit}` : ''}`,
          },
          {
            key: 'dates',
            label: 'Valid',
            render: (c) => `${formatDate(c.startsAt)} – ${formatDate(c.expiresAt)}`,
          },
          { key: 'state', label: 'Status', render: (c) => <StatusBadge status={c.state} /> },
          {
            key: 'actions',
            label: 'Actions',
            render: (c) => (
              <div className="flex justify-end gap-1">
                <UIButton
                  type="button"
                  onClick={() => setEditing(c)}
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground"
                  aria-label={`Edit ${c.code}`}
                >
                  <Pencil size={16} />
                </UIButton>
                <UIButton
                  type="button"
                  onClick={() => setDeleting(c)}
                  variant="ghost"
                  size="icon"
                  className="text-danger hover:bg-red-50 hover:text-danger"
                  aria-label={`Delete ${c.code}`}
                >
                  <Trash2 size={16} />
                </UIButton>
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?._id ? 'Edit coupon' : 'Add coupon'}
        size="max-w-2xl"
      >
        {editing && (
          <CouponForm
            coupon={editing._id ? editing : null}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              reload();
            }}
          />
        )}
      </Modal>
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
        confirmText="Delete"
        title={`Delete ${deleting?.code}?`}
        message="Coupons that were already used are deactivated instead of deleted."
      />
    </div>
  );
}
