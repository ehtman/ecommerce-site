/**
 * src/components/common/Pagination.jsx – "‹ 1 2 [3] 4 5 ›" buttons to move between pages.
 *
 * WHAT: <Pagination page={3} pages={9} onChange={(n) => …} />
 * WHY:  The server sends long lists in PAGES (12 products at a time) together with
 *       meta = { page, limit, total, pages }. This component only ASKS for another page;
 *       the parent decides what that means (ShopPage writes it into the URL: ?page=4).
 * UX:   At most 5 numbers, kept around the current page, so the bar fits on a phone.
 *       Hidden completely when everything fits on one page.
 * UI:   shadcn/ui buttons (outline; the current page is the solid primary one). They stay
 *       <button>s because the parent changes the page in code (onChange), not by a link.
 * A11Y: <nav aria-label="Pagination">, and aria-current="page" marks where you are.
 * USED BY: ShopPage, OrdersPage, ReviewSection and the admin list pages.
 * SEE: docs/concepts/13-data-fetching-and-ui-states.md (pagination UX)
 */
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button as UIButton } from '@/components/ui/button';

const MAX_BUTTONS = 5;

export default function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null; // returning null = render nothing at all

  // The first number to show: keep `page` in the middle (page - 2), but never before 1 and
  // never so late that fewer than 5 numbers fit before the last page. Examples:
  //   page 1 of 9 → 1..5    page 5 of 9 → 3..7    page 9 of 9 → 5..9    page 2 of 3 → 1..3
  const start = Math.max(1, Math.min(page - 2, pages - MAX_BUTTONS + 1));
  const numbers = Array.from({ length: Math.min(MAX_BUTTONS, pages) }, (_, i) => start + i);

  return (
    <nav className="mt-8 flex items-center justify-center gap-1" aria-label="Pagination">
      <UIButton
        type="button"
        variant="outline"
        size="icon-lg"
        className="bg-white"
        disabled={page <= 1} // nothing before page 1
        onClick={() => onChange(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft aria-hidden="true" />
      </UIButton>
      {numbers.map((n) => (
        <UIButton
          key={n}
          type="button"
          variant={n === page ? 'default' : 'outline'}
          size="icon-lg"
          className={n === page ? 'hover:bg-primary-hover' : 'bg-white'}
          onClick={() => onChange(n)}
          aria-label={`Page ${n}`}
          aria-current={n === page ? 'page' : undefined} // undefined = attribute left out
        >
          {n}
        </UIButton>
      ))}
      <UIButton
        type="button"
        variant="outline"
        size="icon-lg"
        className="bg-white"
        disabled={page >= pages} // nothing after the last page
        onClick={() => onChange(page + 1)}
        aria-label="Next page"
      >
        <ChevronRight aria-hidden="true" />
      </UIButton>
    </nav>
  );
}
