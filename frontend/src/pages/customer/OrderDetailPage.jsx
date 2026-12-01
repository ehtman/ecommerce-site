/**
 * src/pages/customer/OrderDetailPage.jsx – one order in detail (/account/orders/:id).
 *
 * WHAT: Items, timeline (status history), totals, payment, shipping address and note, plus:
 *       - "Cancel order" while it is pending or confirmed (asks first, optional reason)
 *       - "Pay now" for an unpaid CARD order (e.g. the customer closed the Stripe page)
 * WHY THE BUTTON RULES HERE? Only to HIDE buttons that would fail. The server checks the same
 *       rules again (400 "Orders that are shipped can no longer be cancelled").
 * ALSO: Stripe's cancel_url points here, so a customer who pressed "back" on Stripe lands on
 *       this page and can try "Pay now" again.
 * USED BY: routes/AppRoutes.jsx (inside AccountLayout, behind ProtectedRoute).
 */
import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { orderApi, paymentApi } from '../../api/shopApi';
import { formatDate, paymentLabel } from '../../utils/format';
import { CANCEL_REASON_MAX, CUSTOMER_CANCELLABLE, PAYMENT_METHODS } from '../../utils/constants';
import { redirectToPayment } from '../../utils/redirect';
import { StatusBadge } from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import { Textarea } from '../../components/common/Input';
import { FullPageSpinner } from '../../components/common/Spinner';
import {
  AddressBlock,
  OrderItems,
  OrderTimeline,
  OrderTotals,
} from '../../components/order/OrderParts';

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false); // is the "Cancel?" dialog open
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false); // a cancel or pay request is running

  useEffect(() => {
    orderApi
      .get(id)
      .then((res) => setOrder(res.data))
      .catch((err) => setError(err.message)); // 404 for other people's orders too
  }, [id]);

  const cancel = async () => {
    setBusy(true);
    try {
      const res = await orderApi.cancel(id, reason.trim() || undefined);
      // The server answers with the updated order (status 'cancelled' + a new history entry).
      // We merge it in so fields only the GET returns (like populated names) stay.
      setOrder((o) => ({ ...o, ...res.data }));
      toast.success(res.message); // "Order cancelled"
      setConfirmCancel(false);
    } catch (err) {
      toast.error(err.message); // e.g. 400 "Orders that are shipped can no longer be cancelled"
    } finally {
      setBusy(false);
    }
  };

  // Unpaid card order → ask for a new Stripe page and go there
  const payNow = async () => {
    setBusy(true);
    try {
      const res = await paymentApi.createCheckoutSession(id);
      if (!redirectToPayment(res.data.url)) throw new Error('Invalid payment link');
      // success: the browser is leaving, keep the button busy
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };

  if (error) {
    return (
      <p className="text-danger">
        {error}{' '}
        <Link to="/account/orders" className="link">
          Back to orders
        </Link>
      </p>
    );
  }
  if (!order) return <FullPageSpinner />;

  const canCancel = CUSTOMER_CANCELLABLE.includes(order.status);
  const canPay =
    order.paymentMethod === PAYMENT_METHODS.CARD &&
    order.paymentStatus === 'pending' &&
    order.status === 'pending';

  return (
    <div className="space-y-4">
      <Link to="/account/orders" className="link text-sm">
        ← All orders
      </Link>
      <Card className="gap-0 flex-row flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="text-xl">{order.orderNumber}</h2>
          <p className="text-sm text-gray-500">Placed on {formatDate(order.createdAt, true)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          {canPay && (
            <Button onClick={payNow} loading={busy}>
              Pay now
            </Button>
          )}
          {canCancel && (
            <Button variant="danger" onClick={() => setConfirmCancel(true)} disabled={busy}>
              Cancel order
            </Button>
          )}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card className="gap-0 p-5">
            <h3 className="mb-2">Items</h3>
            <OrderItems items={order.items} />
          </Card>
          <Card className="gap-0 p-5">
            <h3 className="mb-3">Order timeline</h3>
            <OrderTimeline statusHistory={order.statusHistory} />
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="gap-0 p-5">
            <h3 className="mb-3">Summary</h3>
            <OrderTotals {...order} couponCode={order.coupon?.code} />
          </Card>
          <Card className="gap-0 space-y-1 p-5 text-sm">
            <h3 className="mb-2">Payment</h3>
            <p>{paymentLabel(order.paymentMethod)}</p>
            <p>
              Status: <StatusBadge status={order.paymentStatus} />
            </p>
            {order.trackingNumber && (
              <p>
                Tracking number: <span className="font-semibold">{order.trackingNumber}</span>
              </p>
            )}
          </Card>
          <Card className="gap-0 p-5">
            <h3 className="mb-2">Shipping address</h3>
            <AddressBlock address={order.shippingAddress} />
          </Card>
          {order.note && (
            <Card className="gap-0 p-5 text-sm">
              <h3 className="mb-2">Your note</h3>
              {order.note}
            </Card>
          )}
        </div>
      </div>

      {/* "Are you sure?" with an optional reason. Cancelling puts the items back in stock. */}
      <Modal
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Cancel this order?"
      >
        <p className="text-sm text-gray-600">
          The items will be returned to stock. This cannot be undone.
        </p>
        <div className="mt-3">
          <Textarea
            label="Reason (optional)"
            name="reason"
            rows={2}
            maxLength={CANCEL_REASON_MAX}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmCancel(false)} disabled={busy}>
            Keep order
          </Button>
          <Button variant="danger" onClick={cancel} loading={busy}>
            Cancel order
          </Button>
        </div>
      </Modal>
    </div>
  );
}
