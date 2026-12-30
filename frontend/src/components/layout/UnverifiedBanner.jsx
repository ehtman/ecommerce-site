/**
 * src/components/layout/UnverifiedBanner.jsx – a yellow bar: "please verify your email".
 *
 * WHAT: Shown under the Navbar ONLY for logged-in customers whose email is not verified yet,
 *       with a "Resend email" button (POST /api/auth/resend-verification).
 * WHY:  The server refuses some actions (placing orders, branch 15) until the email is
 *       verified (`requireVerifiedEmail`). Telling the user early avoids a surprise later.
 * USED BY: layouts/MainLayout.jsx.
 */
import { useState } from 'react';
import { Button as UIButton } from '@/components/ui/button';
import { useSelector } from 'react-redux';
import { toast } from 'sonner';
import { authApi } from '../../api/authApi';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { ROLES } from '../../utils/constants';
import { CUSTOMER_ACCOUNTS_ENABLED } from '../../config/features';

export default function UnverifiedBanner() {
  const user = useSelector(selectCurrentUser);
  const [sending, setSending] = useState(false); // true while the request runs

  // Hooks (useSelector, useState) must run on EVERY render, in the same order,
  // so the "early return" comes AFTER them. That's one of the "Rules of Hooks".
  if (
    !CUSTOMER_ACCOUNTS_ENABLED ||
    !user ||
    user.role !== ROLES.CUSTOMER ||
    user.isEmailVerified
  ) {
    return null;
  }

  const resend = async () => {
    setSending(true);
    try {
      const res = await authApi.resendVerification();
      toast.success(res.message); // "Verification email sent"
    } catch (err) {
      toast.error(err.message); // e.g. 429 "Too many requests" from the rate limiter
    } finally {
      setSending(false); // `finally` runs after success AND after failure
    }
  };

  return (
    <div className="bg-amber-50 text-sm text-amber-900">
      <div className="container-page flex flex-wrap items-center justify-center gap-2 py-2 text-center">
        <span>Please verify your email ({user.email}) to place orders.</span>
        <UIButton
          variant="link"
          size="sm"
          onClick={resend}
          disabled={sending}
          className="h-auto p-0 font-semibold text-amber-900 underline"
        >
          {sending ? 'Sending…' : 'Resend email'}
        </UIButton>
      </div>
    </div>
  );
}
