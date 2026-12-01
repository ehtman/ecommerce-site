/**
 * src/components/order/OrderParts.jsx – small building blocks for every "order" screen.
 *
 * WHAT: OrderTimeline (status history), OrderItems (the bought products), OrderTotals
 *       (items − discount + shipping = total) and AddressBlock (a postal address).
 * WHY ONE FILE? They are tiny and always used together. The checkout review step, the order
 *       detail page and (branch 17) the admin order page all show the same pieces, so they
 *       live here instead of being copied into three pages.
 * IMPORTANT: these components only DISPLAY numbers the server calculated. They never add up
 *       prices themselves (see docs/concepts/16-payments-from-the-frontend.md).
 * USED BY: pages/customer/CheckoutPage, OrderDetailPage (and admin pages in branch 17).
 */
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, XCircle } from 'lucide-react';
import { formatDate, formatPrice, thumb } from '../../utils/format';

/**
 * The order's history, oldest first: "pending → confirmed → shipped…".
 * Each entry is { status, at, note?, changedBy? } exactly as the server stores it.
 * The LAST entry is the current status, so it gets a coloured icon and aria-current.
 */
export function OrderTimeline({ statusHistory = [] }) {
  return (
    // <ol> = an ORDERED list: the order of the steps matters, and screen readers say "1 of 3"
    <ol className="space-y-4" aria-label="Order timeline">
      {statusHistory.map((entry, i) => {
        const isCurrent = i === statusHistory.length - 1; // the newest entry
        const cancelled = entry.status === 'cancelled';
        // Who made the change: admins are shown as "store" (customers don't know staff names)
        const by = entry.changedBy?.name
          ? ` · by ${entry.changedBy.role === 'admin' ? 'store' : entry.changedBy.name}`
          : '';
        return (
          // The history never changes order, so the index is a safe React key here
          <li key={i} className="flex gap-3" aria-current={isCurrent ? 'step' : undefined}>
            {/* Icons are decoration only; the status word next to them carries the meaning */}
            {isCurrent && cancelled && (
              <XCircle size={20} className="shrink-0 text-danger" aria-hidden="true" />
            )}
            {isCurrent && !cancelled && (
              <CheckCircle2 size={20} className="shrink-0 text-success" aria-hidden="true" />
            )}
            {!isCurrent && (
              <Circle size={20} className="shrink-0 text-gray-300" aria-hidden="true" />
            )}
            <div>
              <p className="text-sm font-semibold capitalize">{entry.status}</p>
              <p className="text-xs text-gray-500">
                {formatDate(entry.at, true)}
                {by}
              </p>
              {entry.note && <p className="text-sm text-gray-600">{entry.note}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * The products in an order. These are SNAPSHOTS (name, price, image at the time of buying),
 * so an old order still shows what the customer paid even if the product changed since.
 */
export function OrderItems({ items = [] }) {
  return (
    <ul className="divide-y divide-gray-100">
      {items.map((item) => (
        // product id + sku is unique inside one order
        <li key={item.product + item.sku} className="flex items-center gap-3 py-3">
          {/* alt="" : the product name is right next to the image, so the image is decorative */}
          <img
            src={thumb(item.image, 120)}
            alt=""
            className="h-14 w-14 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1">
            <Link
              to={`/product/${item.slug}`}
              className="line-clamp-1 text-sm font-medium hover:text-primary"
            >
              {item.name}
            </Link>
            <p className="text-xs text-gray-500">
              {formatPrice(item.price)} × {item.quantity}
            </p>
          </div>
          <p className="text-sm font-semibold">{formatPrice(item.subtotal)}</p>
        </li>
      ))}
    </ul>
  );
}

/**
 * The money summary. Works for a saved order AND for the checkout preview, because both
 * use the server's field names: { itemsPrice, discountPrice, shippingPrice, totalPrice }.
 */
export function OrderTotals({
  itemsPrice,
  discountPrice = 0,
  shippingPrice,
  totalPrice,
  couponCode,
}) {
  const row = 'flex justify-between text-sm';
  return (
    // <dl> = a description list: each label (dt) describes the amount next to it (dd)
    <dl className="space-y-2">
      <div className={row}>
        <dt className="text-gray-600">Items</dt>
        <dd>{formatPrice(itemsPrice)}</dd>
      </div>
      {/* The discount row only appears when a coupon actually saved money */}
      {discountPrice > 0 && (
        <div className={`${row} text-success`}>
          <dt>Discount{couponCode ? ` (${couponCode})` : ''}</dt>
          <dd>- {formatPrice(discountPrice)}</dd>
        </div>
      )}
      <div className={row}>
        <dt className="text-gray-600">Shipping</dt>
        {/* 0 shipping = free (orders above the free-shipping minimum) */}
        <dd>{shippingPrice ? formatPrice(shippingPrice) : 'Free'}</dd>
      </div>
      <div className="flex justify-between border-t border-gray-200 pt-2 font-bold">
        <dt>Total</dt>
        <dd>{formatPrice(totalPrice)}</dd>
      </div>
    </dl>
  );
}

/** A postal address. <address> is the HTML element for contact information. */
export function AddressBlock({ address }) {
  if (!address) return null; // nothing chosen yet → show nothing
  return (
    <address className="text-sm leading-relaxed text-gray-700 not-italic">
      <span className="font-semibold text-gray-900">{address.fullName}</span> · {address.phone}
      <br />
      {address.addressLine1}
      {address.addressLine2 ? `, ${address.addressLine2}` : ''}
      <br />
      {address.city}, {address.province} {address.postalCode}
    </address>
  );
}
