/**
 * src/pages/public/RegisterPage.jsx – create a customer account (/register).
 *
 * WHAT: Name, email, password + confirmation.
 * FLOW: Zod checks → dispatch(register) → POST /api/auth/register → the server creates a
 *       CUSTOMER (never an admin), emails a verification link and answers { token, user }
 *       → the user is logged in right away → toast → go to ?redirect or home.
 *       Until the email is verified, the yellow UnverifiedBanner is shown.
 * ERRORS: 409 "Email already registered" appears under the email field (server field error).
 * USED BY: routes/AppRoutes.jsx (behind GuestRoute).
 */
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
// Renamed on import: React Hook Form also gives us a function called `register`
import { register as registerUser } from '../../store/slices/authSlice';
import { registerSchema } from '../../utils/validators';
import { applyServerErrors } from '../../utils/format';
import { safeRedirect } from '../../utils/redirect';
import { PASSWORD_HINT } from '../../utils/constants';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import AuthCard from '../../components/auth/AuthCard';
import PasswordInput from '../../components/auth/PasswordInput';

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get('redirect'));

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  // Destructuring picks only what the server needs: confirmPassword is NOT sent
  const onSubmit = async ({ name, email, password }) => {
    try {
      await dispatch(registerUser({ name, email, password })).unwrap();
      toast.success('Account created! Check your email to verify your account.', {
        duration: 5000, // a longer message needs a little more reading time
      });
      navigate(redirect, { replace: true });
    } catch (err) {
      applyServerErrors(err, setError); // e.g. "Email already registered" under the email field
      toast.error(err.message);
    }
  };

  return (
    <AuthCard title="Create your account" subtitle="It only takes a minute.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Full name"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <PasswordInput
          label="Password"
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          error={errors.password?.message}
          {...register('password')}
        />
        <PasswordInput
          label="Confirm password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" loading={isSubmitting} className="w-full">
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-gray-600">
        Already have an account?{' '}
        <Link to="/login" className="link">
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
