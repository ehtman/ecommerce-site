/**
 * src/components/common/Badge.jsx – a small coloured label ("VERIFIED", "PENDING"…).
 *
 * WHAT: the shadcn/ui Badge (src/components/ui/badge.jsx) with our colour names.
 * WHY:  Pages say <Badge color="green"> and get the same look everywhere.
 * USED BY: ProfilePage (role and email status). StatusBadge (branch 15): order pages.
 */
import { cn } from 'cn';
import { Badge as UIBadge } from '@/components/ui/badge';

const COLORS = {
  gray: 'bg-gray-100 text-gray-700',
  blue: 'bg-blue-100 text-blue-700',
  green: 'bg-green-100 text-green-700',
  amber: 'bg-amber-100 text-amber-800',
  red: 'bg-red-100 text-red-700',
};

export default function Badge({ color = 'gray', children, className = '' }) {
  return (
    <UIBadge
      variant="outline"
      className={cn(
        'border-transparent font-semibold tracking-wide uppercase',
        COLORS[color] || COLORS.gray,
        className,
      )}
    >
      {children}
    </UIBadge>
  );
}

// ----- Branch 15: order and payment statuses -----

// One colour per status word. Order statuses: pending → … → delivered / cancelled.
// Payment statuses (pending, paid, failed, refunded) reuse the same colours; coupon states
// (active, scheduled, expired, disabled, used-up) were added for the admin panel (branch 17).
const STATUS_COLORS = {
  pending: 'amber', // waiting for someone to act
  confirmed: 'blue',
  processing: 'blue',
  shipped: 'blue',
  delivered: 'green', // finished well
  paid: 'green',
  cancelled: 'red', // finished badly
  failed: 'red',
  refunded: 'gray',
  active: 'green', // coupons (branch 17)
  scheduled: 'blue',
  expired: 'gray',
  disabled: 'red',
  'used-up': 'amber',
};

// <StatusBadge status="shipped" /> → a blue "SHIPPED" label (unknown words fall back to gray)
export function StatusBadge({ status }) {
  return <Badge color={STATUS_COLORS[status] || 'gray'}>{status}</Badge>;
}
