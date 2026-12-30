/**
 * src/pages/admin/DashboardPage.jsx – the admin landing page (/admin): KPIs + charts.
 *
 * WHAT: Five stat cards (revenue, orders, customers, products, low stock), a revenue line
 *       chart, an "orders by status" donut chart, the latest orders and the best sellers.
 *       A range picker (7 days / 30 days / 12 months) reloads everything.
 * WHY:  The first question an admin has is "how is the shop doing?". One request
 *       (GET /admin/dashboard/stats) answers it; the server does the heavy maths (MongoDB
 *       aggregations), the browser only draws.
 * CHARTS: recharts draws SVG charts from plain arrays. <ResponsiveContainer> makes a chart
 *       as wide as its parent. recharts is only imported by admin pages, so thanks to lazy
 *       loading customers never download it (see docs/concepts/18-code-splitting-lazy-loading.md).
 * WHERE: AppRoutes → AdminRoute → AdminLayout → THIS (index route of /admin, lazy-loaded)
 * SEE: docs/concepts/19-data-tables-admin-ux-charts.md
 */
import { useCallback, useState } from 'react';
import { NativeSelect } from '@/components/ui/native-select';
import { Card } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { AlertTriangle, Banknote, ClipboardList, Package, Users } from 'lucide-react';
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi } from '../../api/adminApi';
import useRequest from '../../hooks/useRequest';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { DASHBOARD_RANGES } from '../../utils/constants';
import { formatDate, formatPrice, thumb } from '../../utils/format';
import { CUSTOMER_ACCOUNTS_ENABLED } from '../../config/features';
import { DataTable, LoadError, PageHeader, StatCard } from '../../components/admin/AdminParts';
import { StatusBadge } from '../../components/common/Badge';
import { FullPageSpinner } from '../../components/common/Spinner';

// One fixed colour per order status, so "cancelled" is always red in the donut chart
const STATUS_COLORS = {
  pending: '#d97706',
  confirmed: '#2563eb',
  processing: '#7c3aed',
  shipped: '#0891b2',
  delivered: '#16a34a',
  cancelled: '#dc2626',
};

// Charts need a size before the browser has measured the page (and in tests, where nothing
// is ever measured). ResponsiveContainer replaces it with the real width once it knows it.
const CHART_START_SIZE = { width: 600, height: 280 };

// A chart is a picture: <figure> + aria-label give screen-reader users its name
function ChartCard({ title, empty, emptyText, children }) {
  return (
    <Card asChild className="gap-0 m-0 p-4">
      <figure aria-label={`${title} chart`}>
        <figcaption className="mb-4 text-lg font-semibold">{title}</figcaption>
        {empty ? <p className="py-16 text-center text-sm text-gray-500">{emptyText}</p> : children}
      </figure>
    </Card>
  );
}

export default function DashboardPage() {
  const user = useSelector(selectCurrentUser);
  const [range, setRange] = useState('30d');
  // A new `range` → a new request function → useRequest loads again
  const request = useCallback(() => adminApi.stats(range), [range]);
  const { data: stats, loading, error, reload } = useRequest(request);

  return (
    <div>
      <PageHeader title="Dashboard">
        <NativeSelect
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="bg-white w-auto"
          aria-label="Date range"
        >
          {DASHBOARD_RANGES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </NativeSelect>
      </PageHeader>
      <p className="-mt-4 mb-6 text-sm text-gray-600">Hello, {user?.name ?? 'admin'}</p>

      {error && <LoadError message={error} onRetry={reload} />}
      {/* First load: nothing to show yet. Later loads keep the old numbers on screen. */}
      {!stats && loading && <FullPageSpinner />}

      {stats && (
        <>
          <div
            className={`grid gap-4 sm:grid-cols-2 ${
              CUSTOMER_ACCOUNTS_ENABLED ? 'xl:grid-cols-5' : 'xl:grid-cols-4'
            }`}
          >
            <StatCard
              label="Revenue (delivered)"
              value={formatPrice(stats.revenue)}
              icon={Banknote}
              tone="bg-green-50 text-success"
            />
            <StatCard label="Orders" value={stats.totalOrders} icon={ClipboardList} />
            {CUSTOMER_ACCOUNTS_ENABLED && (
              <StatCard
                label={`Customers (+${stats.newCustomers} new)`}
                value={stats.totalCustomers}
                icon={Users}
                tone="bg-purple-50 text-purple-600"
              />
            )}
            <StatCard
              label="Active products"
              value={stats.totalProducts}
              icon={Package}
              tone="bg-slate-100 text-slate-700"
            />
            {/* The low-stock card is a shortcut to the page where stock is fixed */}
            <Link to="/admin/inventory" aria-label={`Low stock: ${stats.lowStockCount} products`}>
              <StatCard
                label="Low stock"
                value={stats.lowStockCount}
                icon={AlertTriangle}
                tone="bg-amber-50 text-warning"
              />
            </Link>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
            <ChartCard
              title="Revenue"
              empty={stats.revenueSeries.length === 0}
              emptyText="No delivered orders in this period yet."
            >
              <ResponsiveContainer width="100%" height={280} initialDimension={CHART_START_SIZE}>
                {/* data = [{ date: '2026-11-01', revenue: 12000 }, …]; dataKey picks the field */}
                <LineChart data={stats.revenueSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis
                    fontSize={12}
                    width={70}
                    tickFormatter={(v) => v.toLocaleString('en-PK')}
                  />
                  <Tooltip formatter={(v) => formatPrice(v)} />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard
              title="Orders by status"
              empty={stats.ordersByStatus.length === 0}
              emptyText="No orders yet."
            >
              <ResponsiveContainer width="100%" height={280} initialDimension={CHART_START_SIZE}>
                <PieChart>
                  {/* innerRadius > 0 turns the pie into a donut */}
                  <Pie
                    data={stats.ordersByStatus}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={60}
                    outerRadius={95}
                    paddingAngle={2}
                  >
                    {/* One <Cell> per slice, so each status gets its own colour */}
                    {stats.ordersByStatus.map((s) => (
                      <Cell key={s.status} fill={STATUS_COLORS[s.status]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <div>
              <h2 className="mb-3 text-lg">Recent orders</h2>
              <DataTable
                caption="Recent orders"
                rows={stats.recentOrders}
                emptyText="No orders yet"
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
                  {
                    key: 'user',
                    label: 'Customer',
                    render: (o) =>
                      o.customer?.name || o.guestName || o.user?.name || o.shippingAddress?.fullName,
                  },
                  { key: 'createdAt', label: 'Date', render: (o) => formatDate(o.createdAt) },
                  { key: 'totalPrice', label: 'Total', render: (o) => formatPrice(o.totalPrice) },
                  {
                    key: 'status',
                    label: 'Status',
                    render: (o) => <StatusBadge status={o.status} />,
                  },
                ]}
              />
            </div>
            <div>
              <h2 className="mb-3 text-lg">Top products</h2>
              <DataTable
                caption="Top products"
                rows={stats.topProducts}
                emptyText="No sales yet"
                columns={[
                  {
                    key: 'name',
                    label: 'Product',
                    render: (p) => (
                      <span className="flex items-center gap-2">
                        <img
                          src={thumb(p.image, 80)}
                          alt=""
                          className="h-8 w-8 rounded object-cover"
                        />
                        {p.name}
                      </span>
                    ),
                  },
                  { key: 'sold', label: 'Sold' },
                  { key: 'revenue', label: 'Revenue', render: (p) => formatPrice(p.revenue) },
                ]}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
