/**
 * src/pages/customer/ProfilePage.jsx – "My account" summary (/account/profile). A PLACEHOLDER.
 *
 * WHAT: Shows who is logged in (name, email, role, email status, member since) and a
 *       "Log out" button that asks for confirmation first.
 * WHY A PLACEHOLDER? It proves the whole auth chain works: token → /auth/me → store →
 *       ProtectedRoute → this page. Branch 12 replaces it with the real profile form
 *       (edit name/phone, change password) and adds the Addresses tab.
 * USED BY: routes/AppRoutes.jsx (behind ProtectedRoute, inside AccountLayout).
 */
import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { logoutUser, selectCurrentUser } from '../../store/slices/authSlice';
import { formatDate } from '../../utils/format';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { ConfirmDialog } from '../../components/common/Modal';

// One "label: value" line of the summary. <dt>/<dd> = a description list (term + details).
function Row({ label, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-3">
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className="text-sm font-medium text-gray-900">{children}</dd>
    </div>
  );
}

export default function ProfilePage() {
  // ProtectedRoute guarantees a logged-in customer, so `user` is never null here
  const user = useSelector(selectCurrentUser);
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
      <h2 className="text-lg">Profile details</h2>
      <dl className="mt-2 divide-y divide-gray-100">
        <Row label="Name">{user.name}</Row>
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

      <p className="mt-4 text-sm text-gray-500">
        Editing your name, phone and password, and saving addresses, arrives in branch 12.
      </p>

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
