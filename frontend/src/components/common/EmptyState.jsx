/**
 * src/components/common/EmptyState.jsx – "nothing here yet" box (empty cart, no orders…).
 *
 * WHAT: a dashed shadcn/ui Card with an icon, a title, an optional message and action.
 * USED BY: catalog, cart, wishlist, order and admin pages (empty lists, "not found" states).
 */
import { Inbox } from 'lucide-react';
import { Card } from '@/components/ui/card';

export default function EmptyState({ icon: Icon = Inbox, title, message, action }) {
  return (
    <Card className="items-center justify-center gap-0 border-dashed border-gray-300 px-6 py-12 text-center shadow-none">
      <Icon size={40} className="mb-3 text-gray-400" aria-hidden="true" />
      <h3 className="text-gray-900">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}
