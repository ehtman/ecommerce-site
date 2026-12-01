/**
 * src/components/common/Skeleton.jsx – grey "loading" placeholders.
 *
 * WHAT: the shadcn/ui Skeleton (a pulsing grey box) + a ready-made product-card skeleton.
 * WHY:  Showing the SHAPE of the content while it loads feels faster than a spinner.
 *       aria-hidden: screen readers skip these empty boxes.
 * USED BY: HomePage, ProductGrid, ProductDetailPage, OrdersPage, ReviewSection, admin pages.
 */
import { cn } from 'cn';
import { Skeleton as UISkeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';

export default function Skeleton({ className = '' }) {
  return <UISkeleton aria-hidden="true" className={cn('rounded-lg bg-gray-200', className)} />;
}

export function CardSkeleton() {
  return (
    <Card className="gap-0 overflow-hidden py-0" data-testid="card-skeleton">
      <Skeleton className="aspect-square rounded-none" />
      <div className="space-y-2 p-4">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-9 w-full" />
      </div>
    </Card>
  );
}
