/**
 * src/components/common/QuantitySelector.jsx – a "− 2 +" control for choosing a quantity.
 *
 * WHAT: <QuantitySelector value={qty} max={maxQty} onChange={setQty} />
 * WHY:  Buttons that can only step inside [min, max] make an invalid quantity impossible
 *       (nobody can type "-3" or "abc"). BR-04: at most 10 per cart line and never more than
 *       the stock; the PARENT decides `max` (see ProductDetailPage).
 * CONTROLLED COMPONENT: it shows the `value` its parent gives it and reports changes with
 *       `onChange`; it keeps no state of its own. The parent owns the number.
 * UI:   two shadcn/ui ghost icon buttons inside one bordered group.
 * USED BY: pages/public/ProductDetailPage.jsx and pages/customer/CartPage.jsx (branch 14).
 */
import { Minus, Plus } from 'lucide-react';
import { Button as UIButton } from '@/components/ui/button';

export default function QuantitySelector({ value, min = 1, max = 10, onChange, disabled = false }) {
  return (
    <div
      role="group"
      aria-label="Quantity"
      className="inline-flex items-center rounded-lg border border-input bg-white shadow-xs"
    >
      <UIButton
        type="button"
        variant="ghost"
        size="icon-lg"
        className="rounded-r-none"
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= min} // never below the minimum
        aria-label="Decrease quantity"
      >
        <Minus aria-hidden="true" />
      </UIButton>
      {/* aria-live="polite": screen readers announce the new number after each click */}
      <span className="w-10 text-center text-sm font-semibold" aria-live="polite">
        {value}
      </span>
      <UIButton
        type="button"
        variant="ghost"
        size="icon-lg"
        className="rounded-l-none"
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max} // never above the maximum
        aria-label="Increase quantity"
      >
        <Plus aria-hidden="true" />
      </UIButton>
    </div>
  );
}
