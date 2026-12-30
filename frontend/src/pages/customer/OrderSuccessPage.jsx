/**
 * src/pages/customer/OrderSuccessPage.jsx – "Thank you for your order!" (/order-success/:id).
 *
 * WHAT: Loads the order and shows its number, total and payment method.
 * TWO WAYS TO ARRIVE:
 *   1) Cash on delivery: CheckoutPage navigates here right after placing the order.
 *   2) Card: Stripe sends the browser back here (the server set Stripe's success_url to
 *      /order-success/:id). This is a FULL page load: our app starts again from scratch.
 * WHY POLL FOR CARD ORDERS? Coming back from Stripe proves NOTHING: anyone can type this URL.
 *       The order becomes "paid" only when Stripe's signed WEBHOOK reaches our server, which
 *       can take a few seconds. So we ask the server again every 3 s (up to 10 times) and show
 *       "Confirming your payment…" meanwhile. The browser never decides that an order is paid.
 * USED BY: routes/AppRoutes.jsx (behind ProtectedRoute).
 * SEE: docs/concepts/16-payments-from-the-frontend.md
 */
import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { orderApi } from '../../api/shopApi';
import { formatPrice, paymentLabel } from '../../utils/format';
import {
  PAYMENT_METHODS,
  PAYMENT_POLL_INTERVAL_MS,
  PAYMENT_POLL_MAX_TRIES,
} from '../../utils/constants';
import Spinner, { FullPageSpinner } from '../../components/common/Spinner';
import Modal from '../../components/common/Modal';
import SetInitialPasswordForm from '../../components/auth/SetInitialPasswordForm';
import Button from '../../components/common/Button';
import { CUSTOMER_ACCOUNTS_ENABLED } from '../../config/features';

// Shared look of the two buttons at the bottom
const primaryLink =
  'inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 font-semibold text-white hover:bg-primary-hover';
const secondaryLink =
  'inline-flex min-h-11 items-center justify-center rounded-lg border border-gray-300 px-5 font-semibold hover:bg-gray-50';

export default function OrderSuccessPage() {
  const { id } = useParams(); // the :id part of the URL
  const location = useLocation();
  const guestOrder = location.state?.guestOrder && location.state?.order?._id === id;
  const [order, setOrder] = useState(guestOrder ? location.state.order : null);
  const [error, setError] = useState('');
  const [gaveUp, setGaveUp] = useState(false); // true after the last poll without "paid"
  const [passwordPromptOpen, setPasswordPromptOpen] = useState(
    Boolean(guestOrder && location.state.accountCreated),
  );

  // Load the order once (and again if the URL changes to another order)
  useEffect(() => {
    if (guestOrder) return;
    orderApi
      .get(id)
      .then((res) => setOrder(res.data))
      .catch((err) => setError(err.message)); // e.g. 404 "Order not found"
  }, [id, guestOrder]);

  // A card order that is still unpaid (and not cancelled) is "waiting for Stripe"
  const waitingForPayment =
    order?.paymentMethod === PAYMENT_METHODS.CARD &&
    order.paymentStatus === 'pending' &&
    order.status !== 'cancelled';

  // POLLING: ask the server again every few seconds while we wait for the webhook
  useEffect(() => {
    if (!waitingForPayment) return undefined; // paid / COD → nothing to wait for
    let tries = 0;
    const timer = setInterval(async () => {
      tries += 1;
      try {
        const res = await orderApi.get(id);
        setOrder(res.data); // once paid, waitingForPayment turns false → this effect cleans up
      } catch {
        // a failed check is not fatal: just try again at the next tick
      }
      if (tries >= PAYMENT_POLL_MAX_TRIES) {
        clearInterval(timer);
        setGaveUp(true);
      }
    }, PAYMENT_POLL_INTERVAL_MS);
    // Clean-up: stop the timer when the page closes or we stop waiting (no leaks)
    return () => clearInterval(timer);
  }, [waitingForPayment, id]);

  if (error) {
    return (
      <div className="container-page py-16 text-center">
        <p className="text-danger">{error}</p>
        <Link
          to={CUSTOMER_ACCOUNTS_ENABLED ? '/account/orders' : '/shop'}
          className="link mt-4 inline-block"
        >
          {CUSTOMER_ACCOUNTS_ENABLED ? 'Go to my orders' : 'Back to shop'}
        </Link>
      </div>
    );
  }
  if (!order) return <FullPageSpinner />;

  const paymentFailed = order.paymentStatus === 'failed';

  // Pick the heading, icon and text for the three possible situations
  let icon = <CheckCircle2 size={56} className="mx-auto text-success" aria-hidden="true" />;
  let title = 'Thank you for your order!';
  let text = 'A confirmation email has been sent to you.';
  if (paymentFailed) {
    icon = <XCircle size={56} className="mx-auto text-danger" aria-hidden="true" />;
    title = 'Payment failed';
    text = CUSTOMER_ACCOUNTS_ENABLED
      ? 'Your card was not charged. You can try again from your order page.'
      : 'Your card was not charged. Contact the store with your order number for help.';
  } else if (waitingForPayment && gaveUp) {
    icon = <Clock size={56} className="mx-auto text-warning" aria-hidden="true" />;
    title = 'Payment not confirmed yet';
    text = CUSTOMER_ACCOUNTS_ENABLED
      ? 'This can take a minute. Check your order page shortly – if the payment failed you can try again there.'
      : 'This can take a minute. If payment is not confirmed, contact the store with your order number.';
  } else if (waitingForPayment) {
    icon = <Spinner size="lg" className="text-primary" />;
    title = 'Confirming your payment…';
    text = 'Please wait while we receive confirmation from Stripe.';
  }

  return (
    <div className="container-page flex justify-center py-12">
      <Card className="gap-0 w-full max-w-lg p-8 text-center">
        {icon}
        <h1 className="mt-4 text-2xl">{title}</h1>
        {/* aria-live: screen readers announce the text when polling changes it */}
        <p className="mt-2 text-sm text-gray-500" aria-live="polite">
          {text}
        </p>
        {guestOrder && location.state.accountCreated && (
          <div className="mt-4 rounded-lg bg-green-50 p-4 text-left text-sm text-green-900">
            <p className="font-semibold">Your account is ready and you’re signed in.</p>
            <p className="mt-1">
              Set a password to sign in on another device. If you skip, you’ll stay signed in on
              this device and can set one later from your account.
            </p>
            <Button className="mt-3" onClick={() => setPasswordPromptOpen(true)}>
              Set a password
            </Button>
          </div>
        )}

        <dl className="mt-6 space-y-2 rounded-lg bg-gray-50 p-4 text-left text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-500">Order number</dt>
            <dd className="font-semibold">{order.orderNumber}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">Total</dt>
            <dd className="font-semibold">{formatPrice(order.totalPrice)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">Payment</dt>
            <dd>
              {paymentLabel(order.paymentMethod)}
              {order.paymentMethod === PAYMENT_METHODS.CARD ? ` · ${order.paymentStatus}` : ''}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          {CUSTOMER_ACCOUNTS_ENABLED && (order.user || location.state?.accountCreated) && (
            <Link to={`/account/orders/${order._id}`} className={primaryLink}>
              View order
            </Link>
          )}
          <Link to="/" className={secondaryLink}>
            Continue shopping
          </Link>
        </div>
      </Card>
      <Modal
        open={passwordPromptOpen}
        onClose={() => setPasswordPromptOpen(false)}
        title="Order placed successfully"
        size="max-w-2xl"
      >
        <div className="mb-5 rounded-xl bg-green-50 p-5 text-left text-green-950">
          <p className="text-xl font-semibold">Thank you for your order!</p>
          <p className="mt-1 text-sm">
            Order <strong>{order.orderNumber}</strong> · {formatPrice(order.totalPrice)}
          </p>
        </div>
        <h2 className="text-lg font-semibold">Enter a password to complete your account</h2>
        <p className="mb-4 mt-1 text-sm text-muted-foreground">
          We also sent a one-time password setup link to your email. You can set a password now or
          use that link later.
        </p>
        <SetInitialPasswordForm onComplete={() => setPasswordPromptOpen(false)} />
        <Button
          type="button"
          variant="ghost"
          className="mt-2 w-full"
          onClick={() => setPasswordPromptOpen(false)}
        >
          Skip for now — use the email link later
        </Button>
      </Modal>
    </div>
  );
}
