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
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { googleLogin, login } from '../../store/slices/authSlice';
import { loginSchema } from '../../utils/validators';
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

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' }, // controlled from the start, no "undefined"
  });

  // Shared by email login and Google login
  const afterLogin = (user) => {
    toast.success(`Welcome back, ${user.name}!`);
    navigate(user.role === ROLES.ADMIN ? '/admin' : redirect, { replace: true });
  };

  // Only called when Zod found NO errors. `values` = { email, password }
  const onSubmit = async (values) => {
    try {
      // .unwrap() turns the thunk result back into a normal promise:
      // it RETURNS the payload on success and THROWS our { status, message, errors } on failure
      const { user } = await dispatch(login(values)).unwrap();
      afterLogin(user);
    } catch (err) {
      applyServerErrors(err, setError); // e.g. "Email is invalid" under the email field
      toast.error(err.message); // e.g. "Invalid email or password"
    }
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
    <AuthCard title="Log in" subtitle="Welcome back! Log in to your account.">
      {/* noValidate: switch off the browser's own pop-ups; Zod shows nicer messages instead */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <PasswordInput
          label="Password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <div className="text-right">
          <Link to="/forgot-password" className="link text-sm">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" loading={isSubmitting} className="w-full">
          Log in
        </Button>
      </form>

      <GoogleButton onCredential={onGoogle} />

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
