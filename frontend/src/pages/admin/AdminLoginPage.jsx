/**
 * src/pages/admin/AdminLoginPage.jsx – the separate admin login (/admin/login).
 *
 * WHAT: A full-screen, dark login form that calls POST /api/auth/admin/login.
 * WHY SEPARATE? The admin endpoint only accepts admins (403 for customers) and has its OWN
 *       stricter rate limit on the server. A separate page also keeps admin code out of the
 *       customer bundle: this file is lazy-loaded (see AppRoutes.jsx).
 * USED BY: routes/AppRoutes.jsx (behind GuestRoute, lazy).
 */
import { Link, useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { ShieldCheck } from 'lucide-react';
import { adminLogin } from '../../store/slices/authSlice';
import { loginSchema } from '../../utils/validators';
import { applyServerErrors } from '../../utils/format';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import PasswordInput from '../../components/auth/PasswordInput';

export default function AdminLoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema), // same rules as the customer login
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    try {
      await dispatch(adminLogin(values)).unwrap();
      navigate('/admin', { replace: true });
    } catch (err) {
      applyServerErrors(err, setError);
      toast.error(err.message); // 401 wrong password, 403 "not an admin", 429 rate limit…
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 p-4">
      <Card className="w-full max-w-sm gap-0 p-6 shadow-xl sm:p-8">
        <div className="mb-6 flex items-center gap-2">
          <ShieldCheck className="text-primary" aria-hidden="true" />
          <h1 className="text-xl">ShopEase Admin</h1>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Email"
            type="email"
            autoComplete="username"
            error={errors.email?.message}
            {...register('email')}
          />
          <PasswordInput
            label="Password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <Button type="submit" loading={isSubmitting} className="w-full">
            Log in
          </Button>
        </form>
        <Link to="/" className="mt-6 block text-center text-sm text-gray-500 hover:text-primary">
          ← Back to store
        </Link>
      </Card>
    </div>
  );
}
