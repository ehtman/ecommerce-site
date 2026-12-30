/**
 * src/pages/customer/CheckoutPage.jsx – the 3-step checkout wizard (/checkout).
 *
 * WHAT: Step 1 Address → Step 2 Payment method → Step 3 Review (items, coupon, note, totals)
 *       → "Place order". Cash on delivery goes to /order-success/:id; a card order is sent
 *       to Stripe's own payment page.
 * WHY A WIZARD? One long form with address + payment + coupon is overwhelming on a phone.
 *       Small steps, each with ONE decision, are easier to finish (fewer abandoned carts).
 * STATE: the CHOICES (step, address, payment method, note, coupon code) live in Redux
 *       (checkoutSlice) so they survive a refresh. Server data (addresses, coupon preview)
 *       and short-lived UI flags (loading, errors) stay in useState here.
 * TRUST: every price on this page is only a PREVIEW. We send choices, never amounts; the
 *       server recalculates everything when the order is placed.
 * WHERE: CartPage → THIS PAGE → OrderSuccessPage (COD) or Stripe → OrderSuccessPage (card)
 * USED BY: routes/AppRoutes.jsx (/checkout, behind ProtectedRoute).
 * SEE: docs/concepts/15-multi-step-forms-and-wizard-state.md,
 *      docs/concepts/16-payments-from-the-frontend.md, docs/modules/15-checkout-orders.md
 */
import { useEffect, useState } from 'react';
import { Button as UIButton } from '@/components/ui/button';
import { Input as UIInput } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'sonner';
import { Banknote, Check, CreditCard, MailWarning, Plus } from 'lucide-react';
import { authApi } from '../../api/authApi';
import { addressApi, couponApi, orderApi, paymentApi } from '../../api/shopApi';
import { selectCurrentUser, setUser } from '../../store/slices/authSlice';
import { fetchCart } from '../../store/slices/cartSlice';
import {
  resetCheckout,
  selectCheckout,
  setAddress,
  setCouponCode,
  setNote,
  setPaymentMethod,
  setStep,
} from '../../store/slices/checkoutSlice';
import {
  CARD_ENABLED,
  MAX_ADDRESSES,
  ORDER_NOTE_MAX,
  PAYMENT_METHODS,
} from '../../utils/constants';
import { formatPrice, paymentLabel, thumb } from '../../utils/format';
import { redirectToPayment } from '../../utils/redirect';
import { couponCodeSchema } from '../../utils/validators';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import { Textarea } from '../../components/common/Input';
import Spinner, { FullPageSpinner } from '../../components/common/Spinner';
import AddressForm from '../../components/checkout/AddressForm';
import { AddressBlock, OrderTotals } from '../../components/order/OrderParts';
import { CUSTOMER_ACCOUNTS_ENABLED } from '../../config/features';

// The wizard's steps. Step NUMBERS (1, 2, 3) are stored in Redux; these are only the labels.
const STEPS = ['Address', 'Payment', 'Review'];

// The two ways to pay. Card is offered only when the server has Stripe switched on
// (VITE_PAYMENT_CARD_ENABLED must match the server's PAYMENT_CARD_ENABLED).
const PAYMENT_OPTIONS = [
  {
    value: PAYMENT_METHODS.COD,
    label: 'Cash on Delivery',
    text: 'Pay in cash when your order arrives.',
    icon: Banknote,
    enabled: true,
  },
  {
    value: PAYMENT_METHODS.CARD,
    label: 'Card (Stripe test mode)',
    text: CARD_ENABLED ? 'Pay securely with a card on Stripe.' : 'Not available right now.',
    icon: CreditCard,
    enabled: CARD_ENABLED,
  },
];

/** The progress bar on top: ✓ for finished steps, the current step highlighted. */
function CheckoutSteps({ step }) {
  return (
    <ol className="mb-8 flex items-center gap-2 text-sm" aria-label="Checkout steps">
      {STEPS.map((label, i) => {
        const n = i + 1; // steps are numbered from 1, arrays from 0
        const done = n < step;
        let circle = 'bg-gray-200 text-gray-600'; // a step still to come
        if (done) circle = 'bg-success text-white';
        else if (n === step) circle = 'bg-primary text-white';
        return (
          // aria-current="step" tells screen readers which step the user is on
          <li
            key={label}
            className="flex flex-1 items-center gap-2"
            aria-current={n === step ? 'step' : undefined}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-semibold ${circle}`}
            >
              {done ? <Check size={16} aria-label="done" /> : n}
            </span>
            <span className={n === step ? 'font-semibold' : 'text-gray-500'}>{label}</span>
            {/* a thin line between steps (not after the last one) */}
            {n < STEPS.length && <span className="h-px flex-1 bg-gray-300" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Shown on the review step while the email is not verified. The server refuses orders from
 * unverified customers (403 from `requireVerifiedEmail`), so we explain it BEFORE they click
 * and offer the same "resend" action as the yellow UnverifiedBanner.
 */
function VerifyEmailNotice() {
  const [sending, setSending] = useState(false);

  const resend = async () => {
    setSending(true);
    try {
      const res = await authApi.resendVerification();
      toast.success(res.message); // "Verification email sent"
    } catch (err) {
      toast.error(err.message); // e.g. 429 too many requests
    } finally {
      setSending(false);
    }
  };

  return (
    // role="alert" makes screen readers announce it as soon as it appears
    <div role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
      <p className="flex items-center gap-2 font-semibold">
        <MailWarning size={16} aria-hidden="true" /> Please verify your email before placing an
        order.
      </p>
      <p className="mt-1">Click the link we emailed you, then come back and place your order.</p>
      <UIButton
        type="button"
        variant="link"
        onClick={resend}
        disabled={sending}
        className="mt-2 h-auto p-0 font-semibold text-amber-900 underline"
      >
        {sending ? 'Sending…' : 'Resend verification email'}
      </UIButton>
    </div>
  );
}

export default function CheckoutPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const cart = useSelector((s) => s.cart);
  const checkout = useSelector(selectCheckout); // { step, addressId, paymentMethod, note, couponCode }

  // ----- Local state (only this page needs it) -----
  const [addresses, setAddresses] = useState(null); // null = still loading
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [couponInput, setCouponInput] = useState(checkout.couponCode); // what is typed in the box
  const [couponError, setCouponError] = useState(''); // shown under the coupon box
  const [couponPreview, setCouponPreview] = useState(null); // the server's totals WITH the coupon
  const [applying, setApplying] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [problems, setProblems] = useState([]); // 409: items that are out of stock / unavailable
  const [redirecting, setRedirecting] = useState(false); // card order made, on our way to Stripe
  // The coupon code saved BEFORE this visit (e.g. before a refresh). useState keeps the first
  // value forever, so the effect below runs only once for it.
  const [savedCoupon] = useState(checkout.couponCode);

  // Always start from the server's CURRENT cart (prices or stock may have changed)
  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  // Load the saved addresses once
  useEffect(() => {
    addressApi
      .list()
      .then((res) => setAddresses(res.data))
      .catch((err) => {
        setAddresses([]); // show the page anyway; the customer can add an address
        toast.error(err.message);
      });
  }, []);

  // Pre-select an address: keep the chosen one if it still exists, otherwise the default
  // (or the first). Runs again whenever the list or the choice changes.
  useEffect(() => {
    if (!addresses?.length) return; // nothing loaded yet, or no addresses at all
    if (addresses.some((a) => a._id === checkout.addressId)) return; // choice still valid
    const preferred = addresses.find((a) => a.isDefault) || addresses[0];
    dispatch(setAddress(preferred._id));
    // A remembered address that no longer exists (deleted elsewhere): the customer must see
    // and confirm the new choice, so the wizard goes back to step 1.
    if (checkout.addressId) dispatch(setStep(1));
  }, [addresses, checkout.addressId, dispatch]);

  // After a refresh we still know the coupon CODE, but not its discount: ask the server again.
  // If it is no longer valid (expired, cart too small…) we silently drop it.
  useEffect(() => {
    if (!savedCoupon) return;
    couponApi
      .validate(savedCoupon)
      .then((res) => setCouponPreview(res.data))
      .catch(() => {
        dispatch(setCouponCode(''));
        setCouponInput('');
      });
  }, [savedCoupon, dispatch]);

  // ----- Early returns (AFTER all hooks, see the Rules of Hooks) -----
  // Card order placed: the wizard is reset and the browser is about to load Stripe
  if (redirecting) {
    return (
      <div className="container-page flex min-h-[60vh] flex-col items-center justify-center gap-4 text-primary">
        <Spinner size="lg" />
        <p className="text-gray-700" aria-live="polite">
          Taking you to secure payment…
        </p>
      </div>
    );
  }
  if (addresses === null || (cart.status === 'loading' && cart.items.length === 0)) {
    return <FullPageSpinner />;
  }
  // Nothing to buy → back to the cart. Not while placing: the cart empties when the order is made.
  if (cart.items.length === 0 && !placing) return <Navigate to="/cart" replace />;

  const address = addresses.find((a) => a._id === checkout.addressId);
  // GUARD: steps 2 and 3 need an address. If it is missing (deleted, not loaded) we show step 1,
  // even if Redux remembers a later step. The "current step" is DERIVED, not just stored.
  const step = address ? checkout.step : 1;
  // If card payments were switched off since the choice was saved, fall back to cash
  const paymentMethod = CARD_ENABLED ? checkout.paymentMethod : PAYMENT_METHODS.COD;
  // Totals to show: the coupon preview if there is one, else the cart's own totals.
  // Both come from the server; we never add up prices ourselves.
  const totals = couponPreview || {
    itemsPrice: cart.subtotal,
    discountPrice: 0,
    shippingPrice: cart.shipping,
    totalPrice: cart.total,
  };
  const unverified = !user.isEmailVerified;

  const applyCoupon = async (event) => {
    event.preventDefault(); // the coupon box is a <form>: stop the browser's page reload
    // Check the format first: "!!" can never be a coupon, so no request is needed
    const parsed = couponCodeSchema.safeParse(couponInput);
    if (!parsed.success) {
      setCouponError(parsed.error.issues[0].message);
      return;
    }
    setCouponError('');
    setApplying(true);
    try {
      const res = await couponApi.validate(parsed.data);
      setCouponPreview(res.data); // the server's totals with the discount
      dispatch(setCouponCode(res.data.code)); // remember the code (survives a refresh)
      toast.success(res.message); // "Coupon applied"
    } catch (err) {
      setCouponPreview(null);
      dispatch(setCouponCode(''));
      setCouponError(err.message); // e.g. "Coupon expired", "Minimum order is Rs 3,000"
    } finally {
      setApplying(false);
    }
  };

  const removeCoupon = () => {
    setCouponPreview(null);
    setCouponInput('');
    setCouponError('');
    dispatch(setCouponCode(''));
  };

  // Card orders: ask our server for a Stripe Checkout page, then LEAVE the app to pay there
  const goToStripe = async (orderId) => {
    try {
      const session = await paymentApi.createCheckoutSession(orderId);
      if (redirectToPayment(session.data.url)) return; // the browser now loads Stripe
      throw new Error('Invalid payment link');
    } catch (err) {
      // The ORDER exists already (unpaid). The customer can retry with "Pay now" on its page.
      toast.error(`${err.message}. You can pay from your order page.`);
      navigate(
        CUSTOMER_ACCOUNTS_ENABLED ? `/account/orders/${orderId}` : `/order-success/${orderId}`,
        { replace: true },
      );
    }
  };

  const placeOrder = async () => {
    setPlacing(true);
    setProblems([]);
    try {
      // Only CHOICES are sent. No prices: the server reads the cart and calculates them.
      const res = await orderApi.place({
        addressId: checkout.addressId,
        paymentMethod,
        couponCode: couponPreview?.code || undefined, // undefined = not sent at all
        note: checkout.note.trim() || undefined,
      });
      const order = res.data;
      dispatch(resetCheckout()); // the next checkout starts fresh at step 1
      dispatch(fetchCart()); // the server emptied the cart → the badge goes back to 0

      if (order.paymentMethod === PAYMENT_METHODS.CARD) {
        setRedirecting(true); // show "Taking you to secure payment…" instead of the wizard
        await goToStripe(order._id);
        return;
      }
      toast.success('Order placed!');
      // replace: the Back button must not return to a checkout of an already-placed order
      navigate(`/order-success/${order._id}`, { replace: true });
    } catch (err) {
      // 403 = email not verified (our copy of the user was out of date) → show the notice
      // and the yellow banner, which both read user.isEmailVerified
      if (err.status === 403) dispatch(setUser({ ...user, isEmailVerified: false }));
      // 409 = some items are out of stock / unavailable: list them (errors: [{ name, reason }])
      if (err.status === 409) setProblems(err.errors);
      toast.error(err.message);
      setPlacing(false);
    }
  };

  return (
    <div className="container-page max-w-4xl py-8">
      <h1 className="mb-6">Checkout</h1>
      <CheckoutSteps step={step} />

      {/* ---------- Step 1: shipping address ---------- */}
      {step === 1 && (
        <Card asChild className="gap-0 p-5">
          <section aria-labelledby="step-address">
            <h2 id="step-address" className="mb-4 text-lg">
              Shipping address
            </h2>
            {/* Radio buttons inside <fieldset>: "choose ONE of these" for screen readers */}
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="sr-only">Choose a shipping address</legend>
              {addresses.map((a) => (
                <label
                  key={a._id}
                  className={`cursor-pointer rounded-xl border-2 p-4 ${checkout.addressId === a._id ? 'border-primary bg-blue-50' : 'border-gray-200'}`}
                >
                  {/* sr-only: the radio is invisible, the whole card is the click target */}
                  <input
                    type="radio"
                    name="address"
                    className="sr-only"
                    checked={checkout.addressId === a._id}
                    onChange={() => dispatch(setAddress(a._id))}
                    aria-label={`${a.label}: ${a.fullName}, ${a.city}`}
                  />
                  <p className="mb-1 text-xs font-semibold text-gray-500 uppercase">
                    {a.label}
                    {a.isDefault ? ' · Default' : ''}
                  </p>
                  <AddressBlock address={a} />
                </label>
              ))}
              {/* The server allows 5 addresses; hide the tile when the limit is reached */}
              {addresses.length < MAX_ADDRESSES && (
                <button
                  type="button"
                  onClick={() => setShowAddressForm(true)}
                  className="flex min-h-28 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 text-sm font-medium text-gray-600 hover:border-primary hover:text-primary"
                >
                  <Plus size={18} aria-hidden="true" /> Add new address
                </button>
              )}
            </fieldset>
            {/* Step validation: you can't continue without an address, and we say why */}
            {!address && (
              <p className="mt-4 text-sm text-danger">Add a shipping address to continue.</p>
            )}
            <div className="mt-6 flex justify-end">
              <Button disabled={!address} onClick={() => dispatch(setStep(2))}>
                Continue to payment
              </Button>
            </div>
          </section>
        </Card>
      )}

      {/* ---------- Step 2: payment method ---------- */}
      {step === 2 && (
        <Card asChild className="gap-0 p-5">
          <section aria-labelledby="step-payment">
            <h2 id="step-payment" className="mb-4 text-lg">
              Payment method
            </h2>
            <fieldset className="space-y-3">
              <legend className="sr-only">Choose a payment method</legend>
              {PAYMENT_OPTIONS.map(({ value, label, text, icon: Icon, enabled }) => (
                <label
                  key={value}
                  className={`flex items-center gap-4 rounded-xl border-2 p-4 ${enabled ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'} ${paymentMethod === value ? 'border-primary bg-blue-50' : 'border-gray-200'}`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={value}
                    disabled={!enabled}
                    checked={paymentMethod === value}
                    onChange={() => dispatch(setPaymentMethod(value))}
                    className="accent-primary"
                  />
                  <Icon className="text-primary" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold">{label}</span>
                    <span className="block text-sm text-gray-500">{text}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <div className="mt-6 flex justify-between">
              <Button variant="secondary" onClick={() => dispatch(setStep(1))}>
                Back
              </Button>
              <Button onClick={() => dispatch(setStep(3))}>Review order</Button>
            </div>
          </section>
        </Card>
      )}

      {/* ---------- Step 3: review + coupon + place order ---------- */}
      {step === 3 && (
        <div className="grid gap-6 md:grid-cols-[1fr_320px]">
          <section className="space-y-4" aria-label="Order review">
            <Card className="gap-0 p-5">
              <h2 className="mb-3 text-lg">Items ({cart.itemCount})</h2>
              <ul className="divide-y divide-gray-100">
                {cart.items.map((i) => (
                  <li key={i.product._id} className="flex items-center gap-3 py-3">
                    <img
                      src={thumb(i.product.image, 120)}
                      alt=""
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                    <span className="flex-1 text-sm">
                      {i.product.name} × {i.quantity}
                    </span>
                    <span className="text-sm font-semibold">{formatPrice(i.lineTotal)}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="gap-0 p-5">
              <div className="mb-2 flex justify-between">
                <h2 className="text-lg">Ship to</h2>
                {/* "Change" jumps back to a step; the choices made later are kept */}
                <UIButton
                  type="button"
                  variant="link"
                  className="h-auto p-0"
                  onClick={() => dispatch(setStep(1))}
                  aria-label="Change address"
                >
                  Change
                </UIButton>
              </div>
              <AddressBlock address={address} />
            </Card>
            <Card className="gap-0 p-5">
              <div className="mb-2 flex justify-between">
                <h2 className="text-lg">Payment</h2>
                <UIButton
                  type="button"
                  variant="link"
                  className="h-auto p-0"
                  onClick={() => dispatch(setStep(2))}
                  aria-label="Change payment method"
                >
                  Change
                </UIButton>
              </div>
              <p className="text-sm">{paymentLabel(paymentMethod)}</p>
            </Card>
            <Card className="gap-0 p-5">
              <Textarea
                label="Order note (optional)"
                name="note"
                rows={2}
                maxLength={ORDER_NOTE_MAX} // the browser stops typing at the server's limit
                value={checkout.note}
                onChange={(e) => dispatch(setNote(e.target.value))}
                placeholder="e.g. Please call before delivery"
              />
            </Card>
          </section>

          <Card asChild className="gap-0 h-fit space-y-4 p-5">
            <aside aria-label="Order summary">
              {couponPreview ? (
                <div className="flex items-center justify-between rounded-lg bg-green-50 px-3 py-2 text-sm">
                  <span className="font-semibold text-success">{couponPreview.code} applied</span>
                  <UIButton
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={removeCoupon}
                    className="text-muted-foreground hover:text-danger"
                  >
                    Remove
                  </UIButton>
                </div>
              ) : (
                // A small form of its own, so pressing Enter in the box applies the coupon
                <form onSubmit={applyCoupon} noValidate>
                  <Label htmlFor="coupon" className="mb-1.5">
                    Coupon code
                  </Label>
                  <div className="flex gap-2">
                    <UIInput
                      id="coupon"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      className="h-10 bg-white"
                      placeholder="WELCOME10"
                      aria-invalid={Boolean(couponError)}
                      aria-describedby={couponError ? 'coupon-message' : undefined}
                    />
                    <Button type="submit" variant="secondary" loading={applying}>
                      Apply
                    </Button>
                  </div>
                  {couponError && (
                    <p id="coupon-message" className="mt-1 text-xs text-danger">
                      {couponError}
                    </p>
                  )}
                </form>
              )}

              <OrderTotals {...totals} couponCode={couponPreview?.code} />
              <p className="text-xs text-gray-500">
                Final prices are confirmed by the server when you place the order.
              </p>

              {/* 409 from the server: say WHICH items are the problem and where to fix them */}
              {problems.length > 0 && (
                <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-danger">
                  <p className="font-semibold">Some items need attention:</p>
                  <ul className="list-disc pl-5">
                    {problems.map((p, i) => (
                      <li key={i}>
                        {p.name || 'Item'}: {p.reason}
                      </li>
                    ))}
                  </ul>
                  <Link to="/cart" className="mt-2 inline-block font-semibold underline">
                    Go to cart
                  </Link>
                </div>
              )}
              {unverified && <VerifyEmailNotice />}

              <Button
                className="w-full"
                onClick={placeOrder}
                loading={placing}
                disabled={cart.hasIssues || unverified}
              >
                {paymentMethod === PAYMENT_METHODS.CARD ? 'Place order & pay' : 'Place order'}
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => dispatch(setStep(2))}>
                Back
              </Button>
            </aside>
          </Card>
        </div>
      )}

      <Modal
        open={showAddressForm}
        onClose={() => setShowAddressForm(false)}
        title="Add new address"
        size="max-w-2xl"
      >
        <AddressForm
          onCancel={() => setShowAddressForm(false)}
          onSaved={(saved) => {
            setShowAddressForm(false);
            // Add it to the list NOW, so the new choice is valid immediately…
            setAddresses((list) => [...list, saved]);
            // …then reload the list (the server may have changed which address is the default)
            addressApi
              .list()
              .then((res) => setAddresses(res.data))
              .catch((err) => toast.error(err.message));
            dispatch(setAddress(saved._id)); // and select the new address right away
          }}
        />
      </Modal>
    </div>
  );
}
