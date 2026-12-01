/**
 * src/components/auth/PasswordInput.jsx – a password field with a show/hide eye button.
 *
 * WHAT: our Input (shadcn/ui underneath) + a small ghost icon button on the right.
 * WHY:  Typing a password blind causes mistakes; the eye lets the user check it.
 *       aria-pressed tells screen readers whether the password is currently visible.
 */
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button as UIButton } from '@/components/ui/button';
import Input from '../common/Input';

export default function PasswordInput({ error, ...props }) {
  const [show, setShow] = useState(false); // false = hidden (dots)

  return (
    <div className="relative">
      <Input type={show ? 'text' : 'password'} error={error} className="pr-11" {...props} />
      <UIButton
        type="button" // NOT "submit": clicking the eye must not send the form
        variant="ghost"
        size="icon"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Hide password' : 'Show password'}
        aria-pressed={show}
        className="absolute top-[26px] right-0.5 text-muted-foreground hover:bg-transparent hover:text-foreground"
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </UIButton>
    </div>
  );
}
