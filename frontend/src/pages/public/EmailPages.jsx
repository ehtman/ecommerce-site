/**
 * src/pages/public/EmailPages.jsx – the three pages that links in our EMAILS open.
 *
 *   VerifyEmailPage    /verify-email?token=…    → POST /api/auth/verify-email
 *   ForgotPasswordPage /forgot-password         → POST /api/auth/forgot-password
 *   ResetPasswordPage  /reset-password?token=…  → POST /api/auth/reset-password
 *
 * WHY TOGETHER? They are small and share the same building blocks (AuthCard, a token from the
 *       URL, a success/error message). The server builds these links from its CLIENT_URL /
 *       FRONTEND_URL setting, so the paths here must match the backend's email templates.
 * WHY NOT REDUX? Nothing else in the app needs this data. API → local useState is enough.
 * USED BY: routes/AppRoutes.jsx (public: they work logged in or out).
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { CheckCircle2, XCircle } from 'lucide-react';
import { authApi } from '../../api/authApi';
import { selectCurrentUser, setUser } from '../../store/slices/authSlice';
import { forgotSchema, resetSchema } from '../../utils/validators';
import { applyServerErrors } from '../../utils/format';
import { PASSWORD_HINT } from '../../utils/constants';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import AuthCard from '../../components/auth/AuthCard';
import PasswordInput from '../../components/auth/PasswordInput';

// A big ✓ or ✗ with a message. role="alert" makes screen readers read it out when it appears.
function ResultMessage({ ok, children }) {
  const Icon = ok ? CheckCircle2 : XCircle;
  return (
    <div className="text-center" role="alert">
      <Icon
        size={48}
        className={`mx-auto ${ok ? 'text-success' : 'text-danger'}`}
        aria-hidden="true"
      />
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  // One state object for the request: 'loading' → 'success' | 'error'
  const [result, setResult] = useState({ status: 'loading', message: '', verifiedId: null });
  // useRef = a box that keeps a value between renders WITHOUT causing a re-render.
  // We use it to send the request only ONCE: React StrictMode runs effects twice in
  // development, and a verification token can only be used once.
  const called = useRef(false);

  useEffect(() => {
    if (!token || called.current) return; // no token → nothing to send (handled below)
    called.current = true;
    authApi
      .verifyEmail(token)
      .then((res) =>
        setResult({ status: 'success', message: res.message, verifiedId: res.data?._id }),
      )
      .catch((err) => setResult({ status: 'error', message: err.message, verifiedId: null }));
  }, [token]);

  // If the person who just verified is the one logged in, update their user in the store
  // so the yellow "please verify" banner disappears without a reload.
  useEffect(() => {
    const isSameUser = user && user._id === result.verifiedId;
    if (result.status === 'success' && isSameUser && !user.isEmailVerified) {
      dispatch(setUser({ ...user, isEmailVerified: true })); // a NEW object: never mutate state
    }
  }, [result, user, dispatch]);

  // A link without ?token= can never work: say so right away, no request needed
  if (!token) {
    return (
      <AuthCard title="Email verification">
        <ResultMessage ok={false}>
          <p className="mt-3">The verification link is missing its token.</p>
        </ResultMessage>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Email verification">
      {result.status === 'loading' && (
        <div className="flex justify-center py-6 text-primary">
          <Spinner />
        </div>
      )}
      {result.status === 'success' && (
        <ResultMessage ok>
          <p className="mt-3">{result.message}</p>
          <Link to="/" className="link mt-4 inline-block">
            Start shopping
          </Link>
        </ResultMessage>
      )}
      {result.status === 'error' && (
        <ResultMessage ok={false}>
          <p className="mt-3">{result.message}</p>
          <p className="mt-2 text-sm text-gray-500">
            Log in and use “Resend email” in the yellow bar to get a new link.
          </p>
        </ResultMessage>
      )}
    </AuthCard>
  );
}

// ---------------------------------------------------------------------------------------------
export function ForgotPasswordPage() {
  // '' = the form is shown; a message = the request worked, show the message instead
  const [sent, setSent] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(forgotSchema), defaultValues: { email: '' } });

  const onSubmit = async ({ email }) => {
    try {
      const res = await authApi.forgotPassword(email);
      // The server answers the SAME message whether the email exists or not, so nobody can
      // use this form to find out who has an account ("user enumeration" protection).
      setSent(res.message);
    } catch (err) {
      toast.error(err.message); // e.g. 429 too many requests
    }
  };

  return (
    <AuthCard
      title="Forgot password"
      subtitle="Enter your email and we will send you a reset link."
    >
      {sent ? (
        <ResultMessage ok>
          <p className="mt-3 text-sm">{sent}</p>
          <Link to="/login" className="link mt-4 inline-block">
            Back to login
          </Link>
        </ResultMessage>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email')}
          />
          <Button type="submit" loading={isSubmitting} className="w-full">
            Send reset link
          </Button>
          <p className="text-center text-sm">
            <Link to="/login" className="link">
              Back to login
            </Link>
          </p>
        </form>
      )}
    </AuthCard>
  );
}

// ---------------------------------------------------------------------------------------------
export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token');
  const isAccountSetup = params.get('setup') === '1';
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async ({ password }) => {
    try {
      const res = await authApi.resetPassword(token, password);
      // The reset also logs out every other device (the server bumps tokenVersion),
      // so the user logs in again with the new password.
      toast.success(
        isAccountSetup ? 'Password set. You can now log in.' : res.message,
      );
      navigate('/login', { replace: true });
    } catch (err) {
      applyServerErrors(err, setError); // e.g. a password policy error from the server
      toast.error(err.message); // e.g. "Reset link is invalid or has expired"
    }
  };

  if (!token) {
    return (
      <AuthCard title="Reset password">
        <p className="text-sm">
          This reset link is invalid.{' '}
          <Link to="/forgot-password" className="link">
            Request a new one
          </Link>
          .
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={isAccountSetup ? 'Complete your account' : 'Choose a new password'}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <PasswordInput
          label="New password"
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          error={errors.password?.message}
          {...register('password')}
        />
        <PasswordInput
          label="Confirm new password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" loading={isSubmitting} className="w-full">
          {isAccountSetup ? 'Complete account' : 'Reset password'}
        </Button>
      </form>
    </AuthCard>
  );
}
