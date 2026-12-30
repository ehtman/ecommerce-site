/**
 * src/pages/admin/OrderDetailPage.jsx – one order, seen by the shop, with "Update status".
 *
 * WHAT: Items, totals, the status timeline, the customer, the shipping address, payment info
 *       and a form that moves the order to its NEXT status.
 * STATE MACHINE: an order can only move along fixed arrows (ORDER_TRANSITIONS):
 *       pending → confirmed → processing → shipped → delivered, and cancelled from the first
 *       three. The dropdown offers ONLY the allowed next states, so an impossible change
 *       (e.g. delivered → pending) can't even be chosen. The server checks the same table.
 * EXTRA FIELDS: "shipped" needs a tracking number; "cancelled" asks for a reason (the note).
 * WHERE: OrdersPage / Dashboard / CustomerDetailPage → THIS (/admin/orders/:id)
 */
import { useCallback, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { adminApi } from '../../api/adminApi';
import useRequest from '../../hooks/useRequest';
import { ORDER_TRANSITIONS } from '../../utils/constants';
import { formatDate } from '../../utils/format';
import { LoadError, PageHeader } from '../../components/admin/AdminParts';
import { StatusBadge } from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input, { Select } from '../../components/common/Input';
import { FullPageSpinner } from '../../components/common/Spinner';
import { CUSTOMER_ACCOUNTS_ENABLED } from '../../config/features';
import {
  AddressBlock,
  OrderItems,
  OrderTimeline,
  OrderTotals,
} from '../../components/order/OrderParts';

// Only shows the statuses this order is allowed to move to
function StatusUpdateForm({ order, onUpdated }) {
  const options = ORDER_TRANSITIONS[order.status] || [];
  const [status, setStatus] = useState(options[0] || '');
  const [note, setNote] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingError, setTrackingError] = useState('');
  const [saving, setSaving] = useState(false);

  // delivered and cancelled are END states: nothing more can happen
  if (!options.length) {
    return (
      <p className="text-sm text-gray-500">
        This order is {order.status}. No further changes are possible.
      </p>
    );
  }

  const submit = async (e) => {
    e.preventDefault(); // stop the browser's own form submit (it would reload the page)
    if (status === 'shipped' && !trackingNumber.trim()) {
      setTrackingError('Tracking number is required to mark as shipped');
      return;
    }
    setSaving(true);
    try {
      const res = await adminApi.updateOrderStatus(order._id, {
        status,
        note: note.trim() || undefined, // undefined fields are left out of the JSON
        trackingNumber: status === 'shipped' ? trackingNumber.trim() : undefined,
      });
      toast.success(res.message);
      onUpdated(); // reload the order → new status, timeline and next options
    } catch (err) {
      toast.error(err.message); // e.g. 400 "Cannot change status from shipped to cancelled"
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <Select
        label="New status"
        name="status"
        value={status}
        onChange={(e) => setStatus(e.target.value)}
      >
        {options.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </Select>
      {status === 'shipped' && (
        <Input
          label="Tracking number"
          name="trackingNumber"
          value={trackingNumber}
          onChange={(e) => {
            setTrackingNumber(e.target.value);
            setTrackingError('');
          }}
          error={trackingError}
          maxLength={50}
        />
      )}
      <Input
        label={status === 'cancelled' ? 'Reason' : 'Note (optional)'}
        name="note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={200}
      />
      {/* A cancel is destructive (stock goes back, the customer is emailed): red button */}
      <Button
        type="submit"
        loading={saving}
        variant={status === 'cancelled' ? 'danger' : 'primary'}
        className="w-full"
      >
        Mark as {status}
      </Button>
    </form>
  );
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const request = useCallback(() => adminApi.order(id), [id]);
  const { data: order, error, reload } = useRequest(request);

  if (error && !order) return <LoadError message={error} onRetry={reload} />;
  if (!order) return <FullPageSpinner />;

  const customerName =
    order.customer?.name ||
    order.guestName ||
    order.user?.name ||
    order.shippingAddress.fullName;
  const customerEmail = order.customer?.email || order.guestEmail || order.user?.email;
  const customerPhone = order.customer?.phone || order.shippingAddress.phone;

  return (
    <div>
      <Link to="/admin/orders" className="link text-sm">
        ← All orders
      </Link>
      <PageHeader title={order.orderNumber}>
        <StatusBadge status={order.status} />
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card asChild className="gap-0 p-5">
            <section>
              <h2 className="mb-2 text-lg">Items</h2>
              <OrderItems items={order.items} />
            </section>
          </Card>
          <Card asChild className="gap-0 p-5">
            <section>
              <h2 className="mb-3 text-lg">Totals</h2>
              <OrderTotals {...order} couponCode={order.coupon?.code} />
            </section>
          </Card>
          <Card asChild className="gap-0 p-5">
            <section>
              <h2 className="mb-3 text-lg">Timeline</h2>
              <OrderTimeline statusHistory={order.statusHistory} />
            </section>
          </Card>
        </div>
        <div className="space-y-4">
          <Card asChild className="gap-0 p-5">
            <section>
              <h2 className="mb-3 text-lg">Update status</h2>
              {/* key = status: after an update the form starts fresh with the NEW options */}
              <StatusUpdateForm key={order.status} order={order} onUpdated={reload} />
            </section>
          </Card>
          <Card asChild className="gap-0 space-y-1 p-5 text-sm">
            <section>
              <h2 className="mb-2 text-lg">Customer</h2>
              <p className="font-semibold">{customerName}</p>
              <p className="text-gray-600">{customerEmail || 'No email provided'}</p>
              <p className="text-gray-600">{customerPhone}</p>
              {CUSTOMER_ACCOUNTS_ENABLED && order.user?._id && (
                <Link to={`/admin/customers/${order.user._id}`} className="link">
                  View customer
                </Link>
              )}
            </section>
          </Card>
          <Card asChild className="gap-0 p-5">
            <section>
              <h2 className="mb-2 text-lg">Ship to</h2>
              <AddressBlock address={order.shippingAddress} />
            </section>
          </Card>
          <Card asChild className="gap-0 space-y-1 p-5 text-sm">
            <section>
              <h2 className="mb-2 text-lg">Payment</h2>
              <p>
                {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Card (Stripe)'} ·{' '}
                <StatusBadge status={order.paymentStatus} />
              </p>
              {order.paidAt && (
                <p className="text-gray-600">Paid on {formatDate(order.paidAt, true)}</p>
              )}
              {order.trackingNumber && (
                <p>
                  Tracking: <span className="font-semibold">{order.trackingNumber}</span>
                </p>
              )}
            </section>
          </Card>
          {order.note && (
            <Card asChild className="gap-0 p-5 text-sm">
              <section>
                <h2 className="mb-2 text-lg">Customer note</h2>
                {order.note}
              </section>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
