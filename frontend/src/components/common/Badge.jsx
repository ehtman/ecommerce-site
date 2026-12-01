/**
 * src/components/common/Badge.jsx – a small coloured label ("VERIFIED", "PENDING"…).
 *
 * WHAT: the shadcn/ui Badge (src/components/ui/badge.jsx) with our colour names.
 * WHY:  Pages say <Badge color="green"> and get the same look everywhere.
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
