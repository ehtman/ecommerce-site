/**
 * src/components/common/Input.jsx – labelled form fields with an error/hint line.
 *
 * WHAT: shadcn/ui Label + Input (and NativeSelect / Textarea below), wired for accessibility:
 *       label ↔ field (htmlFor/id), aria-invalid when there is an error, and
 *       aria-describedby pointing at the error/hint text.
 * WHY:  Every form field needs the same three parts. Linking the label to the input
 *       (htmlFor = id) lets users click the label and lets screen readers announce it.
 * USED BY: all auth forms (and PasswordInput). Branch 12 adds Select, Textarea and Checkbox
 *          below (same look, same label/error wiring), first used by the AddressForm.
 *
 * Usage with React Hook Form:
 *   <Input label="Email" error={errors.email?.message} {...register('email')} />
 * `register('email')` returns { name, onChange, onBlur, ref }. Spreading it onto the field
 * connects it to the form. React 19 passes `ref` as a normal prop, which is why
 * this component does not need forwardRef any more.
 */
import { cn } from 'cn';
import { Input as UIInput } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea as UITextarea } from '@/components/ui/textarea';

// The label + message parts shared by every field. `children` is the actual form control.
function Field({ label, error, hint, fieldId, children }) {
  const message = error || hint; // an error wins over a hint
  return (
    <div>
      {label && (
        <Label htmlFor={fieldId} className="mb-1.5">
          {label}
        </Label>
      )}
      {children}
      {message && (
        <p
          id={`${fieldId}-message`}
          className={cn('mt-1 text-xs', error ? 'text-danger' : 'text-muted-foreground')}
        >
          {message}
        </p>
      )}
    </div>
  );
}

// aria-* props shared by every field: "has an error?" + "which text describes me?"
const ariaFor = (fieldId, error, hint) => ({
  'aria-invalid': Boolean(error),
  'aria-describedby': error || hint ? `${fieldId}-message` : undefined,
});

export default function Input({ label, error, hint, id, name, className = '', ...props }) {
  const fieldId = id || name; // the input's id, used by the label and the message below
  return (
    <Field label={label} error={error} hint={hint} fieldId={fieldId}>
      <UIInput
        id={fieldId}
        name={name}
        {...ariaFor(fieldId, error, hint)}
        className={cn('h-10 bg-white', className)}
        {...props}
      />
    </Field>
  );
}

/**
 * A labelled dropdown (shadcn NativeSelect = a real <select>, so React Hook Form and the
 * phone's own picker both keep working). The <option>s are passed as children:
 *   <Select label="Province" {...register('province')}>
 *     {PROVINCES.map((p) => <option key={p}>{p}</option>)}
 *   </Select>
 * An <option> without a `value` uses its text as the value, so "Punjab" is sent as "Punjab".
 */
export function Select({ label, error, hint, id, name, className = '', children, ...props }) {
  const fieldId = id || name;
  return (
    <Field label={label} error={error} hint={hint} fieldId={fieldId}>
      <NativeSelect
        id={fieldId}
        name={name}
        {...ariaFor(fieldId, error, hint)}
        wrapperClassName="w-full"
        className={cn('h-10 bg-white', className)}
        {...props}
      >
        {children}
      </NativeSelect>
    </Field>
  );
}

// A labelled multi-line text field (order notes, review comments, admin descriptions)
export function Textarea({ label, error, hint, id, name, rows = 4, className = '', ...props }) {
  const fieldId = id || name;
  return (
    <Field label={label} error={error} hint={hint} fieldId={fieldId}>
      <UITextarea
        id={fieldId}
        name={name}
        rows={rows}
        {...ariaFor(fieldId, error, hint)}
        className={cn('bg-white', className)}
        {...props}
      />
    </Field>
  );
}

/**
 * A checkbox with its text on the right. Clicking the text ticks the box too (htmlFor = id).
 * It stays a real <input type="checkbox">: register('isDefault') then gives true/false
 * (not text), which is exactly what the server expects.
 */
export function Checkbox({ label, id, name, ...props }) {
  const fieldId = id || name;
  return (
    <div className="flex items-center gap-2">
      <input
        type="checkbox"
        id={fieldId}
        name={name}
        className="size-4 cursor-pointer rounded border-input accent-primary"
        {...props}
      />
      <Label htmlFor={fieldId} className="cursor-pointer font-normal text-foreground">
        {label}
      </Label>
    </div>
  );
}
