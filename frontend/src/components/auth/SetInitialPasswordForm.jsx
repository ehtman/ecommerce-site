import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { userApi } from '../../api/authApi';
import { initialPasswordSchema } from '../../utils/validators';
import { applyServerErrors } from '../../utils/format';
import { PASSWORD_HINT } from '../../utils/constants';
import { setSession } from '../../store/slices/authSlice';
import { useDispatch } from 'react-redux';
import Button from '../common/Button';
import PasswordInput from './PasswordInput';

export default function SetInitialPasswordForm({ onComplete, submitLabel = 'Set password' }) {
  const dispatch = useDispatch();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(initialPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const submit = async ({ password }) => {
    try {
      const response = await userApi.setInitialPassword(password);
      dispatch(setSession(response.data));
      toast.success(response.message);
      onComplete?.();
    } catch (error) {
      applyServerErrors(error, setError);
      toast.error(error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <PasswordInput
        label="Create a strong password"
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
        {submitLabel}
      </Button>
    </form>
  );
}
