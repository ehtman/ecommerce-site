/**
 * src/pages/admin/CustomersPage.jsx – all customer accounts, searchable.
 *
 * WHAT: Name (links to CustomerDetailPage), email (+ "Unverified"), number of orders, money
 *       spent, join date and account status. Search by name/email, filter active/deactivated.
 * WHY:  Support work starts here: "a customer called about order X" → find them → open them.
 * WHERE: AdminLayout → THIS (/admin/customers, lazy-loaded)
 */
import { useCallback, useState } from 'react';
import { Input as UIInput } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import useDebounce from '../../hooks/useDebounce';
import useRequest from '../../hooks/useRequest';
import { formatDate, formatPrice } from '../../utils/format';
import { DataTable, LoadError, PageHeader } from '../../components/admin/AdminParts';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';

export default function CustomersPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 400);

  const request = useCallback(
    () => adminApi.customers({ page, search: search || undefined, status: status || undefined }),
    [page, search, status],
  );
  const { data, meta, loading, error, reload } = useRequest(request);

  return (
    <div>
      <PageHeader title="Customers" />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
        <UIInput
          className="bg-white"
          type="search"
          placeholder="Search name or email…"
          value={searchInput}
          onChange={(e) => {
            setSearchInput(e.target.value);
            setPage(1);
          }}
          aria-label="Search customers"
        />
        <NativeSelect
          className="bg-white"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Status"
        >
          <option value="">All customers</option>
          <option value="active">Active</option>
          <option value="inactive">Deactivated</option>
        </NativeSelect>
      </div>
      {error && <LoadError message={error} onRetry={reload} />}
      <DataTable
        caption="Customers"
        loading={loading}
        rows={data || []}
        emptyText="No customers found"
        columns={[
          {
            key: 'name',
            label: 'Name',
            render: (u) => (
              <Link to={`/admin/customers/${u._id}`} className="link">
                {u.name}
              </Link>
            ),
          },
          {
            key: 'email',
            label: 'Email',
            render: (u) => (
              <span>
                {u.email}
                {!u.isEmailVerified && (
                  <Badge color="amber" className="ml-2">
                    Unverified
                  </Badge>
                )}
              </span>
            ),
          },
          { key: 'orderCount', label: 'Orders' },
          { key: 'totalSpent', label: 'Spent', render: (u) => formatPrice(u.totalSpent) },
          { key: 'createdAt', label: 'Joined', render: (u) => formatDate(u.createdAt) },
          {
            key: 'isActive',
            label: 'Status',
            render: (u) => (
              <Badge color={u.isActive ? 'green' : 'red'}>
                {u.isActive ? 'Active' : 'Deactivated'}
              </Badge>
            ),
          },
        ]}
      />
      <Pagination page={meta.page} pages={meta.pages} onChange={setPage} />
    </div>
  );
}
