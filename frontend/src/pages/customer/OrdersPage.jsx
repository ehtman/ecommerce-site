/**
 * src/pages/customer/OrdersPage.jsx – "My orders" (/account/orders).
 *
 * WHAT: The customer's orders, newest first, 10 per page, with a status filter.
 * URL STATE: the filter and the page number live in the URL (?status=shipped&page=2), not in
 *       useState. Then a refresh, the Back button and a shared link all show the SAME list.
 *       useSearchParams() reads and writes them like a tiny piece of state.
 * DATA: GET /orders/my → data: orders, meta: { page, limit, total, pages }.
 * USED BY: routes/AppRoutes.jsx (inside AccountLayout, behind ProtectedRoute).
 */
import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/native-select';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Package } from 'lucide-react';
import { orderApi } from '../../api/shopApi';
import { formatDate, formatPrice } from '../../utils/format';
import { ORDER_STATUSES } from '../../utils/constants';
import { StatusBadge } from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import Skeleton from '../../components/common/Skeleton';

export default function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  // Read the filters from the URL. Unknown statuses are ignored (anyone can edit a URL).
  const rawStatus = searchParams.get('status') || '';
  const status = ORDER_STATUSES.includes(rawStatus) ? rawStatus : '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1); // "abc" or "-3" → page 1

  const [result, setResult] = useState(null); // { orders, meta } of the LAST answer
  const [loadedKey, setLoadedKey] = useState(''); // which filter that answer belongs to
  const key = `${status}|${page}`; // identifies the list we WANT to show

  // Fetch whenever the filter or the page changes
  useEffect(() => {
    let ignore = false; // set when a newer request starts: a slow old answer must not win
    orderApi
      .myOrders({ page, status: status || undefined }) // undefined = parameter not sent
      .then((res) => {
        if (ignore) return;
        setResult({ orders: res.data, meta: res.meta });
        setLoadedKey(`${status}|${page}`);
      })
      .catch((err) => {
        if (ignore) return;
        toast.error(err.message);
        setResult({ orders: [], meta: { page: 1, pages: 1 } });
        setLoadedKey(`${status}|${page}`);
      });
    return () => {
      ignore = true;
    };
  }, [status, page]);

  // "Loading" is DERIVED: the answer we have is not for the filter we want (yet)
  const loading = loadedKey !== key;

  // Changing the filter starts again at page 1; changing the page keeps the filter
  const changeStatus = (value) => setSearchParams(value ? { status: value } : {});
  const changePage = (n) =>
    setSearchParams(status ? { status, page: String(n) } : { page: String(n) });

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2>My orders</h2>
        <NativeSelect
          value={status}
          onChange={(e) => changeStatus(e.target.value)}
          className="bg-white"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </NativeSelect>
      </div>

      {/* Skeletons while loading: the list's shape appears before its data */}
      {loading && (
        <div className="space-y-3" data-testid="orders-loading">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      )}
      {!loading && result.orders.length === 0 && (
        <EmptyState
          icon={Package}
          title={status ? `No ${status} orders` : 'No orders yet'}
          message="When you place an order it will show up here."
          action={
            <Link to="/" className="link">
              Start shopping
            </Link>
          }
        />
      )}
      {!loading && result.orders.length > 0 && (
        <ul className="space-y-3">
          {result.orders.map((o) => (
            <li key={o._id}>
              {/* The whole card is one link to the order's detail page */}
              <Card
                asChild
                className="flex-row flex-wrap items-center justify-between gap-3 p-4 transition hover:shadow-md"
              >
                <Link to={`/account/orders/${o._id}`}>
                  <div>
                    <p className="font-semibold">{o.orderNumber}</p>
                    <p className="text-sm text-gray-500">
                      {formatDate(o.createdAt)} ·{' '}
                      {/* total quantity: 2 × shirt + 1 × cap = 3 items */}
                      {o.items.reduce((n, i) => n + i.quantity, 0)} items · {o.paymentMethod}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{formatPrice(o.totalPrice)}</span>
                    <StatusBadge status={o.status} />
                  </div>
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {!loading && (
        <Pagination page={result.meta.page} pages={result.meta.pages} onChange={changePage} />
      )}
    </div>
  );
}
