/**
 * src/pages/admin/CustomerDetailPage.jsx – one customer: details, orders, activate/deactivate.
 *
 * WHAT: Contact details and badges (active, verified, sign-in method), the customer's orders,
 *       and a button that deactivates (or re-activates) the account after a confirmation.
 * WHY CONFIRM? Deactivating logs the customer out and blocks their login: a big step that
 *       must not happen from a mis-click. The dialog says exactly what will happen.
 * WHERE: CustomersPage / OrderDetailPage → THIS (/admin/customers/:id)
 */
import { useCallback, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { adminApi } from '../../api/adminApi';
import useRequest from '../../hooks/useRequest';
import { formatDate, formatPrice } from '../../utils/format';
import { DataTable, LoadError, PageHeader } from '../../components/admin/AdminParts';
import Badge, { StatusBadge } from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { ConfirmDialog } from '../../components/common/Modal';
import { FullPageSpinner } from '../../components/common/Spinner';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const request = useCallback(() => adminApi.customer(id), [id]);
  const { data, error, reload } = useRequest(request); // data = { user, orders }
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  if (error && !data) return <LoadError message={error} onRetry={reload} />;
  if (!data) return <FullPageSpinner />;
  const { user, orders } = data;

  const toggle = async () => {
    setBusy(true);
    try {
      const res = await adminApi.setCustomerStatus(id, !user.isActive); // flip the current state
      toast.success(res.message);
      setConfirm(false);
      reload(); // fetch the updated customer, so the badge and button change
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Link to="/admin/customers" className="link text-sm">
        ← All customers
      </Link>
      <PageHeader title={user.name}>
        <Button variant={user.isActive ? 'danger' : 'primary'} onClick={() => setConfirm(true)}>
          {user.isActive ? 'Deactivate' : 'Activate'}
        </Button>
      </PageHeader>

      {/* <dl> = a description list: perfect for "label: value" pairs */}
      <Card asChild className="gap-0 mb-6 grid gap-4 p-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <dl>
          <div>
            <dt className="text-gray-500">Email</dt>
            <dd className="font-medium">{user.email}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Phone</dt>
            <dd className="font-medium">{user.phone || '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Joined</dt>
            <dd className="font-medium">{formatDate(user.createdAt)}</dd>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <Badge color={user.isActive ? 'green' : 'red'}>
              {user.isActive ? 'Active' : 'Deactivated'}
            </Badge>
            <Badge color={user.isEmailVerified ? 'blue' : 'amber'}>
              {user.isEmailVerified ? 'Verified' : 'Unverified'}
            </Badge>
            <Badge>{user.authProvider}</Badge>
          </div>
        </dl>
      </Card>

      <h2 className="mb-3 text-lg">Orders ({orders.length})</h2>
      <DataTable
        caption="Customer orders"
        rows={orders}
        emptyText="This customer has no orders"
        columns={[
          {
            key: 'orderNumber',
            label: 'Order',
            render: (o) => (
              <Link to={`/admin/orders/${o._id}`} className="link">
                {o.orderNumber}
              </Link>
            ),
          },
          { key: 'createdAt', label: 'Date', render: (o) => formatDate(o.createdAt) },
          { key: 'totalPrice', label: 'Total', render: (o) => formatPrice(o.totalPrice) },
          {
            key: 'paymentStatus',
            label: 'Payment',
            render: (o) => <StatusBadge status={o.paymentStatus} />,
          },
          { key: 'status', label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
        ]}
      />

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={toggle}
        loading={busy}
        danger={user.isActive}
        title={user.isActive ? 'Deactivate this customer?' : 'Activate this customer?'}
        message={
          user.isActive
            ? 'They will be logged out and cannot log in until activated again.'
            : 'They will be able to log in again.'
        }
        confirmText={user.isActive ? 'Deactivate' : 'Activate'}
      />
    </div>
  );
}
