/**
 * src/components/common/Spinner.jsx – the loading indicator.
 *
 * WHAT: lucide's spinning "loader" icon (the same one shadcn/ui uses) with role="status",
 *       so screen readers announce "Loading".
 * USED BY: Button (while `loading`), pages that wait for data, FullPageSpinner.
 */
import { Loader2 } from 'lucide-react';
import { cn } from 'cn';

const SIZES = { sm: 'size-4', md: 'size-8', lg: 'size-12' };

export default function Spinner({ size = 'md', className = '' }) {
  return (
    <span role="status" aria-label="Loading" className={cn('inline-flex', className)}>
      <Loader2 aria-hidden="true" className={cn('animate-spin', SIZES[size])} />
    </span>
  );
}

// A spinner in the middle of the page (used while a whole page or route is loading)
export function FullPageSpinner() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center text-primary">
      <Spinner size="lg" />
    </div>
  );
}
