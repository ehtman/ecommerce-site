/**
 * src/pages/public/LoginPage.jsx – the customer login form (/login).
 *
 * WHAT: Email + password form, "forgot password" link, optional Google button.
 * FLOW: submit → Zod checks the fields in the browser → dispatch(login) → POST /api/auth/login
 *       → the slice saves { token, user } → toast "Welcome back" → go to ?redirect or home.
 *       Admins who log in here are sent to /admin.
 * ERRORS: field errors from the server appear under the inputs; the message also as a toast.
 * USED BY: routes/AppRoutes.jsx (behind GuestRoute). Sequence diagram:
 *          docs/modules/11-foundation-auth.md
 *
 * FIRST FORM: React Hook Form (RHF) manages the form for us:
 *   - useForm() returns `register` (connects an input), `handleSubmit` (validates, then
 *     calls our onSubmit with the values) and `formState` (errors, isSubmitting…)
 *   - zodResolver(loginSchema) makes RHF validate with our Zod schema
 *   - isSubmitting is true while our async onSubmit runs → the button shows a spinner
 */
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { authApi } from '../../api/authApi';
import { googleLogin, login } from '../../store/slices/authSlice';
import { emailOnlySchema, loginPasswordSchema } from '../../utils/validators';
import { applyServerErrors } from '../../utils/format';
import { safeRedirect } from '../../utils/redirect';
import { ROLES } from '../../utils/constants';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import AuthCard from '../../components/auth/AuthCard';
import PasswordInput from '../../components/auth/PasswordInput';
import GoogleButton from '../../components/auth/GoogleButton';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  // useSearchParams() reads the "?key=value" part of the URL, e.g. ?redirect=/account/profile
  const [params] = useSearchParams();
  const rawRedirect = params.get('redirect');
  const redirect = safeRedirect(rawRedirect); // never leave our own site (open-redirect guard)
  const [passwordStep, setPasswordStep] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [setupNotice, setSetupNotice] = useState('');

  const emailForm = useForm({
    resolver: zodResolver(emailOnlySchema),
    defaultValues: { email: '' },
  });
  const passwordForm = useForm({
    resolver: zodResolver(loginPasswordSchema),
    defaultValues: { password: '' },
  });

  // Shared by email login and Google login
  const afterLogin = (user) => {
    toast.success(`Welcome back, ${user.name}!`);
    navigate(user.role === ROLES.ADMIN ? '/admin' : redirect, { replace: true });
  };

  const continueWithEmail = async ({ email }) => {
    try {
      const response = await authApi.requestPasswordSetup(email);
      setLoginEmail(email);
      setSetupNotice(response.message);
      setPasswordStep(true);
    } catch (err) {
      applyServerErrors(err, emailForm.setError);
      toast.error(err.message);
    }
  };

  const submitPassword = async ({ password }) => {
    try {
      const { user } = await dispatch(login({ email: loginEmail, password })).unwrap();
      afterLogin(user);
    } catch (err) {
      applyServerErrors(err, passwordForm.setError);
      toast.error(err.message);
    }
  };

  const goBackToEmail = () => {
    passwordForm.reset();
    setSetupNotice('');
    setPasswordStep(false);
  };

  const onGoogle = async (credential) => {
    try {
      const { user } = await dispatch(googleLogin(credential)).unwrap();
      afterLogin(user);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AuthCard
      title="Log in"
      subtitle={
        passwordStep
          ? 'Enter your password, or use the setup link sent if your account still needs a password.'
          : 'Enter your email to continue.'
      }
    >
      {/* noValidate: switch off the browser's own pop-ups; Zod shows nicer messages instead */}
      {!passwordStep ? (
        <form
          onSubmit={emailForm.handleSubmit(continueWithEmail)}
          className="space-y-4"
          noValidate
        >
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            error={emailForm.formState.errors.email?.message}
            {...emailForm.register('email')}
          />
          <div className="text-right">
            <Link to="/forgot-password" className="link text-sm">
              Forgot password?
            </Link>
          </div>
          <Button type="submit" loading={emailForm.formState.isSubmitting} className="w-full">
            Continue
          </Button>
          <GoogleButton onCredential={onGoogle} />
        </form>
      ) : (
        <form
          onSubmit={passwordForm.handleSubmit(submitPassword)}
          className="space-y-4"
          noValidate
        >
          <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">
            <p className="font-medium">{loginEmail}</p>
            <p className="mt-1">{setupNotice}</p>
          </div>
          <PasswordInput
            label="Password"
            autoComplete="current-password"
            error={passwordForm.formState.errors.password?.message}
            {...passwordForm.register('password')}
          />
          <Button type="submit" loading={passwordForm.formState.isSubmitting} className="w-full">
            Log in
          </Button>
          <Button type="button" variant="ghost" onClick={goBackToEmail} className="w-full">
            Use a different email
          </Button>
          <GoogleButton onCredential={onGoogle} />
        </form>
      )}

      <p className="mt-6 text-center text-sm text-gray-600">
        New to ShopEase?{' '}
        {/* Keep the redirect when switching to Register, so the user still ends up where they wanted */}
        <Link
          to={rawRedirect ? `/register?redirect=${encodeURIComponent(redirect)}` : '/register'}
          className="link"
        >
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}
