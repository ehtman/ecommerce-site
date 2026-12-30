/**
 * src/pages/admin/OrdersPage.jsx – every order in the shop, with filters.
 *
 * WHAT: Status tabs (All, pending, confirmed…), a search box (order number or customer
 *       email), a payment-status filter, a date range and pagination. The order number links
 *       to the admin OrderDetailPage, where the status is changed.
 * WHY TABS? The daily job is "work through pending orders". One click on "pending" shows
 *       exactly that queue. aria-pressed tells screen readers which tab is on.
 * WHERE: AdminLayout → THIS (/admin/orders, lazy-loaded)
 */
import { useCallback, useState } from 'react';
import { Input as UIInput } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import useDebounce from '../../hooks/useDebounce';
import useRequest from '../../hooks/useRequest';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '../../utils/constants';
import { formatDate, formatPrice } from '../../utils/format';
import { DataTable, LoadError, PageHeader } from '../../components/admin/AdminParts';
import { StatusBadge } from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';

const TABS = [{ value: '', label: 'All' }, ...ORDER_STATUSES.map((s) => ({ value: s, label: s }))];

export default function OrdersPage() {
  const [f, setF] = useState({
    status: '',
    paymentStatus: '',
    from: '',
    to: '',
    search: '',
    page: 1,
  });
  const search = useDebounce(f.search, 400);

  // Plain values (not the whole object) as useCallback dependencies: only a REAL filter change
  // creates a new request
  const { status, paymentStatus, from, to, page } = f;
  const request = useCallback(() => {
    const params = { status, paymentStatus, from, to, search, page };
    // Leave empty filters out of the URL (?status=&from= would mean "match nothing" to some APIs)
    Object.keys(params).forEach((k) => {
      if (params[k] === '') delete params[k];
    });
    return adminApi.orders(params);
  }, [status, paymentStatus, from, to, search, page]);
  const { data, meta, loading, error, reload } = useRequest(request);

  // Changing any filter goes back to page 1
  const change = (name, value) =>
    setF((old) => ({ ...old, [name]: value, page: name === 'page' ? value : 1 }));

  return (
    <div>
      <PageHeader title="Orders" />
      {/* overflow-x-auto: on a phone the tabs scroll sideways instead of wrapping */}
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Order status">
        {TABS.map((t) => (
          <button
            key={t.value || 'all'}
            type="button"
            aria-pressed={f.status === t.value}
            onClick={() => change('status', t.value)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium capitalize ${
              f.status === t.value
                ? 'bg-primary text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <UIInput
          className="bg-white"
          type="search"
          placeholder="Order number or customer email"
          value={f.search}
          onChange={(e) => change('search', e.target.value)}
          aria-label="Search orders"
        />
        <NativeSelect
          className="bg-white"
          value={f.paymentStatus}
          onChange={(e) => change('paymentStatus', e.target.value)}
          aria-label="Payment status"
        >
          <option value="">Any payment status</option>
          {PAYMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </NativeSelect>
        <UIInput
          className="bg-white"
          type="date"
          value={f.from}
          max={f.to || undefined}
          onChange={(e) => change('from', e.target.value)}
          aria-label="From date"
        />
        <UIInput
          className="bg-white"
          type="date"
          value={f.to}
          min={f.from || undefined}
          onChange={(e) => change('to', e.target.value)}
          aria-label="To date"
        />
      </div>

      {error && <LoadError message={error} onRetry={reload} />}
      <DataTable
        caption="Orders"
        loading={loading}
        rows={data || []}
        emptyText="No orders match these filters"
        columns={[
          {
            key: 'orderNumber',
            label: 'Order #',
            render: (o) => (
              <Link to={`/admin/orders/${o._id}`} className="link">
                {o.orderNumber}
              </Link>
            ),
          },
          {
            key: 'user',
            label: 'Customer',
            render: (o) => (
              <div>
                <p>{o.customer?.name || o.guestName || o.user?.name || o.shippingAddress?.fullName}</p>
                <p className="text-xs text-gray-500">
                  {o.customer?.email || o.guestEmail || o.user?.email}
                </p>
              </div>
            ),
          },
          { key: 'createdAt', label: 'Date', render: (o) => formatDate(o.createdAt) },
          { key: 'totalPrice', label: 'Total', render: (o) => formatPrice(o.totalPrice) },
          {
            key: 'payment',
            label: 'Payment',
            render: (o) => (
              <span className="flex items-center gap-2">
                {o.paymentMethod} <StatusBadge status={o.paymentStatus} />
              </span>
            ),
          },
          { key: 'status', label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
        ]}
      />
      <Pagination page={meta.page} pages={meta.pages} onChange={(p) => change('page', p)} />
    </div>
  );
}
