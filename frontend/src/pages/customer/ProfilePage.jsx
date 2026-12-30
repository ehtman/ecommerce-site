/**
 * src/pages/customer/ProfilePage.jsx – "My account → Profile" (/account/profile).
 *
 * WHAT: Three cards:
 *        1) Account summary – who is logged in (email, role, email status, sign-in method,
 *           member since) + "Log out" with a confirmation.
 *        2) Profile details – edit name and phone      → PUT /api/users/profile
 *        3) Change password – current + new + confirm  → PUT /api/users/password
 * WHY TWO SEPARATE FORMS? They are two different actions with different rules and endpoints.
 *       Each form has its own useForm(), so an error in one never blocks the other.
 * FLOWS:
 *   - Profile saved → the server returns the updated user → dispatch(setUser(user)) → the
 *     Navbar shows the new name immediately (it reads the same Redux state).
 *   - Password changed → the server makes EVERY old token invalid and returns a fresh one →
 *     dispatch(setToken(token)) (store/index.js also saves it to localStorage). Without this,
 *     the very next request would get a 401 and log the user out.
 *   - A wrong current password answers 401. Normally a 401 means "session over", but
 *     api/axios.js lists /users/password as the one exception, so the user stays logged in
 *     and just sees "Current password is incorrect" under the field.
 * USED BY: routes/AppRoutes.jsx (behind ProtectedRoute, inside AccountLayout).
 * SEE: docs/concepts/11-form-state-and-update-strategies.md
 */
import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { LogOut } from 'lucide-react';
import { userApi } from '../../api/authApi';
import { logoutUser, selectCurrentUser, setToken, setUser } from '../../store/slices/authSlice';
import { changePasswordSchema, profileSchema } from '../../utils/validators';
import { applyServerErrors, formatDate } from '../../utils/format';
import { PASSWORD_HINT, PHONE_HINT } from '../../utils/constants';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { ConfirmDialog } from '../../components/common/Modal';
import PasswordInput from '../../components/auth/PasswordInput';
import SetInitialPasswordForm from '../../components/auth/SetInitialPasswordForm';

// One "label: value" line of the summary. <dt>/<dd> = a description list (term + details).
function Row({ label, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-3">
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className="text-sm font-medium text-gray-900">{children}</dd>
    </div>
  );
}

// The form's values for a user. `phone` is optional on the server, so it may be missing:
// the input still needs a string ('' = empty field), never undefined.
const profileValues = (user) => ({ name: user.name, phone: user.phone || '' });

// Card 1: read-only facts about the account + log out
function AccountSummary({ user }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const handleLogout = async () => {
    setLeaving(true);
    await dispatch(logoutUser());
    navigate('/', { replace: true });
  };

  return (
    <Card className="gap-0 p-5">
      <h2 className="text-lg">Account summary</h2>
      <dl className="mt-2 divide-y divide-gray-100">
        <Row label="Email">{user.email}</Row>
        <Row label="Role">
          <Badge color="blue">{user.role}</Badge>
        </Row>
        <Row label="Email status">
          {user.isEmailVerified ? (
            <Badge color="green">Verified</Badge>
          ) : (
            <Badge color="amber">Not verified</Badge>
          )}
        </Row>
        <Row label="Signs in with">{user.authProvider === 'google' ? 'Google' : 'Email'}</Row>
        {user.createdAt && <Row label="Member since">{formatDate(user.createdAt)}</Row>}
      </dl>

      <Button variant="secondary" className="mt-5" onClick={() => setConfirmOpen(true)}>
        <LogOut size={16} aria-hidden="true" /> Log out
      </Button>

      <ConfirmDialog
        open={confirmOpen}
        title="Log out?"
        message="You will need your email and password to log in again."
        confirmText="Log out"
        loading={leaving}
        onConfirm={handleLogout}
        onClose={() => setConfirmOpen(false)}
      />
    </Card>
  );
}

// Card 2: edit name + phone
function ProfileForm({ user }) {
  const dispatch = useDispatch();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    // isDirty = "has the user changed anything compared with the starting values?"
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: profileValues(user),
  });

  const onSubmit = async (values) => {
    try {
      // PESSIMISTIC update: we wait for the server's answer and only then change the store.
      // If the request fails, nothing on screen pretended it had worked.
      const res = await userApi.updateProfile(values);
      dispatch(setUser(res.data)); // the Navbar shows the new name right away
      // reset(newValues) makes the SAVED values the new "starting point": isDirty → false,
      // so "Save changes" is disabled again until the user edits something.
      reset(profileValues(res.data));
      toast.success(res.message); // "Profile updated"
    } catch (err) {
      applyServerErrors(err, setError); // e.g. "Phone must be 03XXXXXXXXX" under Phone
      toast.error(err.message);
    }
  };

  return (
    <Card className="gap-0 p-5">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <h2 className="text-lg">Profile details</h2>
        <Input
          label="Full name"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <Input
          label="Phone (optional)"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="03001234567"
          hint={PHONE_HINT}
          error={errors.phone?.message}
          {...register('phone')}
        />
        {/* Disabled until something changed: no pointless "save the same values" requests */}
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
          Save changes
        </Button>
      </form>
    </Card>
  );
}

// Card 3: change password (not for Google-only accounts: they have no password)
function PasswordForm({ user }) {
  const dispatch = useDispatch();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  // Hooks (useForm above) must run on EVERY render in the same order, so this early return
  // comes AFTER them ("rules of hooks", see docs/concepts/03-hooks.md).
  if (user.authProvider === 'google') {
    return (
      <Card className="gap-0 p-5">
        <h2 className="text-lg">Password</h2>
        <p className="mt-2 text-sm text-gray-600">
          You sign in with Google, so there is no password to change here. Use &quot;Forgot
          password&quot; on the login page if you want to create one.
        </p>
      </Card>
    );
  }

  if (user.passwordSetupRequired) {
    return (
      <Card className="gap-0 p-5">
        <h2 className="text-lg">Finish setting up your password</h2>
        <p className="my-3 text-sm text-muted-foreground">
          You can set a password now to sign in again on another device.
        </p>
        <SetInitialPasswordForm />
      </Card>
    );
  }

  // Only the two passwords go to the server; confirmPassword is a client-side check
  const onSubmit = async ({ currentPassword, newPassword }) => {
    try {
      const res = await userApi.changePassword({ currentPassword, newPassword });
      // The old token stopped working the moment the password changed → keep the new one
      dispatch(setToken(res.data.token));
      reset(); // empty all three fields: passwords should not stay on screen
      toast.success(res.message); // "Password updated"
    } catch (err) {
      // 401 "Current password is incorrect" / 400 "New password must be different"
      applyServerErrors(err, setError);
      toast.error(err.message);
    }
  };

  return (
    <Card className="gap-0 p-5">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <h2 className="text-lg">Change password</h2>
        <PasswordInput
          label="Current password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          {...register('currentPassword')}
        />
        <PasswordInput
          label="New password"
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <PasswordInput
          label="Confirm new password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" loading={isSubmitting}>
          Update password
        </Button>
      </form>
    </Card>
  );
}

export default function ProfilePage() {
  // ProtectedRoute guarantees a logged-in customer, so `user` is never null here
  const user = useSelector(selectCurrentUser);

  return (
    // xl (≥1280px): two columns; smaller screens: one column
    <div className="grid gap-6 xl:grid-cols-2">
      <AccountSummary user={user} />
      {/* key={user._id}: if a DIFFERENT user ever shows here, React builds a fresh form
          (new defaultValues) instead of keeping the previous person's typing */}
      <ProfileForm key={user._id} user={user} />
      <PasswordForm user={user} />
    </div>
  );
}
