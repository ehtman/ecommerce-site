/**
 * src/components/common/Button.jsx – the ONE button used everywhere.
 *
 * WHAT: Our button API (variant, loading, disabled) on top of the shadcn/ui Button
 *       (src/components/ui/button.jsx). Pages keep using <Button variant="danger" loading>…
 *       and never need to know shadcn's variant names.
 * WHY:  Same size, colours and behaviour on every page. `loading` also DISABLES the button,
 *       so a user can't send the same form twice by double-clicking.
 * USED BY: every form and dialog.
 *
 * Usage: <Button type="submit" loading={isSubmitting}>Log in</Button>
 */
import { cn } from 'cn';
import { Button as UIButton } from '@/components/ui/button';
import Spinner from './Spinner';

// Our variant name → shadcn variant + the brand classes we keep on top of it
const VARIANTS = {
  primary: { variant: 'default', className: 'hover:bg-primary-hover' },
  secondary: { variant: 'outline', className: 'bg-white' },
  danger: { variant: 'destructive', className: 'bg-danger hover:bg-red-700' },
  ghost: { variant: 'ghost', className: '' },
};

export default function Button({
  variant = 'primary',
  loading = false,
  disabled = false,
  className = '',
  children, // whatever is written between <Button> and </Button>
  // type="button" by default: a plain <button> inside a <form> would otherwise SUBMIT the form
  type = 'button',
  ...props // "rest props": any other attribute (onClick, aria-label…) is passed straight through
}) {
  const v = VARIANTS[variant] || VARIANTS.primary;
  return (
    <UIButton
      type={type}
      variant={v.variant}
      size="lg"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn('min-h-10 font-semibold', v.className, className)}
      {...props}
    >
      {/* `a && b` renders b only when a is true: the spinner shows only while loading */}
      {loading && <Spinner size="sm" />}
      {children}
    </UIButton>
  );
}
