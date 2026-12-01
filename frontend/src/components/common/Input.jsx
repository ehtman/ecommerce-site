/**
 * src/components/common/Input.jsx – a labelled text field with an error/hint line.
 *
 * WHAT: shadcn/ui Label + Input, wired for accessibility:
 *       label ↔ input (htmlFor/id), aria-invalid when there is an error, and
 *       aria-describedby pointing at the error/hint text.
 * WHY:  Works with react-hook-form: `{...register('email')}` passes name, onChange,
 *       onBlur and ref straight through `...props` (React 19 passes `ref` like a prop).
 */
import { cn } from 'cn';
import { Input as UIInput } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function Input({ label, error, hint, id, name, className = '', ...props }) {
  const fieldId = id || name; // the input's id, used by the label and the message below
  const messageId = `${fieldId}-message`; // the id of the error/hint line
  const message = error || hint; // an error wins over a hint

  return (
    <div>
      {label && (
        <Label htmlFor={fieldId} className="mb-1.5">
          {label}
        </Label>
      )}
      <UIInput
        id={fieldId}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={message ? messageId : undefined}
        className={cn('h-10 bg-white', className)}
        {...props}
      />
      {message && (
        <p
          id={messageId}
          className={cn('mt-1 text-xs', error ? 'text-danger' : 'text-muted-foreground')}
        >
          {message}
        </p>
      )}
    </div>
  );
}
