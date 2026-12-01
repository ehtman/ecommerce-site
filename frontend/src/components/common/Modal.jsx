/**
 * src/components/common/Modal.jsx – a dialog box on top of the page, and a "Are you sure?" version.
 *
 * WHAT: <Modal open onClose title>…</Modal> and <ConfirmDialog … onConfirm />, drawn with the
 *       shadcn/ui dialog styles (overlay, panel, close button).
 * WHY:  Destructive actions (log out, delete, cancel an order) should ask first.
 * HOW:  Rendered only when `open` is true. Closes on Escape, on the ✕ button, or a click on
 *       the dark backdrop. role="dialog" + aria-modal + aria-labelledby describe it to
 *       screen readers.
 * WHY NOT shadcn's Radix Dialog? Radix hides the rest of the page
 *       from screen readers while a dialog is open. Our dialogs sometimes stay open to show
 *       an error next to the page behind them (e.g. a failed delete keeps the address card
 *       and the dialog), so we keep this small hand-made version with shadcn's look.
 * USED BY: ProfilePage (log out), AddressesPage, CartPage, CheckoutPage, order pages,
 *          ReviewSection and the admin pages (forms and "are you sure?" dialogs).
 */
import { useEffect, useId } from 'react';
import { XIcon } from 'lucide-react';
import { cn } from 'cn';
import { Button as UIButton } from '@/components/ui/button';
import Button from './Button';

// Our `size` prop → the max width from the `sm` breakpoint up (phones use the full width)
const SIZES = {
  'max-w-md': 'sm:max-w-md',
  'max-w-lg': 'sm:max-w-lg',
  'max-w-2xl': 'sm:max-w-2xl',
};

export default function Modal({ open, onClose, title, children, size = 'max-w-lg' }) {
  // useId() creates a unique, stable id, so the dialog can point at its own title
  const titleId = useId();

  // useEffect = "do something AFTER React has drawn the screen" (here: listen for the Escape key).
  // The function we RETURN is the clean-up: React runs it when the modal closes or unmounts.
  useEffect(() => {
    if (!open) return undefined; // closed → nothing to listen to
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null; // returning null = render nothing

  return (
    // The backdrop click is a mouse shortcut only; keyboard users close with Escape (above)
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 animate-in fade-in-0 sm:items-center sm:p-4"
      onClick={onClose}
      data-testid="modal-backdrop"
    >
      {/* stopPropagation: a click INSIDE the box must not bubble up to the backdrop and close it */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'grid max-h-[90vh] w-full gap-4 overflow-y-auto rounded-t-xl border bg-white p-5 shadow-lg animate-in fade-in-0 zoom-in-95 sm:rounded-xl',
          SIZES[size] || SIZES['max-w-lg'],
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h3 id={titleId} className="leading-none">
            {title}
          </h3>
          <UIButton
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close"
            className="text-muted-foreground"
          >
            <XIcon />
          </UIButton>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
}

// A ready-made "Are you sure?" dialog with Back + Confirm buttons
export function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message,
  confirmText = 'Confirm',
  onConfirm,
  onClose,
  loading = false,
  danger = true, // red confirm button for destructive actions
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="max-w-md">
      {message && <p className="text-sm text-muted-foreground">{message}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Back
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
          {confirmText}
        </Button>
      </div>
    </Modal>
  );
}
