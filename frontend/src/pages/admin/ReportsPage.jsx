/**
 * src/pages/admin/ReportsPage.jsx – the sales report: totals, a chart, tables and CSV export.
 *
 * WHAT: Pick a date range and a grouping (day / week / month). The page shows totals,
 *       a revenue bar chart, a per-period table, sales by category and top products.
 *       "Export CSV" downloads the per-period table as a spreadsheet file.
 * WHY CSV IN THE BROWSER? The data is already on screen. Building the file here (utils/format.js
 *       downloadCsv) needs no extra endpoint and works offline once the report is loaded.
 * WHERE: AdminLayout → THIS (/admin/reports, lazy-loaded)
 */
import { useCallback, useState } from 'react';
import { Input as UIInput } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Card } from '@/components/ui/card';
import { Download } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminApi } from '../../api/adminApi';
import useRequest from '../../hooks/useRequest';
import { downloadCsv, formatPrice } from '../../utils/format';
import { DataTable, LoadError, PageHeader, StatCard } from '../../components/admin/AdminParts';
import Button from '../../components/common/Button';
import Skeleton from '../../components/common/Skeleton';

// "YYYY-MM-DD" of n days ago (864e5 = milliseconds in a day)
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);

export default function ReportsPage() {
  // Default: the last 30 days, one row per day
  const [filters, setFilters] = useState({ from: daysAgo(30), to: daysAgo(0), groupBy: 'day' });
  const request = useCallback(() => adminApi.salesReport(filters), [filters]);
  const { data: report, loading, error, reload } = useRequest(request);

  const change = (name, value) => setFilters((f) => ({ ...f, [name]: value }));

  // The CSV has a header row, then one row per period (numbers stay plain for spreadsheets)
  const exportCsv = () => {
    const rows = [
      ['Period', 'Orders', 'Items sold', 'Revenue (Rs)', 'Average order (Rs)'],
      ...report.rows.map((r) => [r.period, r.orders, r.itemsSold, r.revenue, r.averageOrderValue]),
    ];
    downloadCsv(`shopease-sales-${filters.from}-to-${filters.to}.csv`, rows);
  };

  return (
    <div>
      <PageHeader title="Sales report">
        {/* Disabled while loading or when there is nothing to export */}
        <Button variant="secondary" onClick={exportCsv} disabled={loading || !report?.rows.length}>
          <Download size={16} aria-hidden="true" /> Export CSV
        </Button>
      </PageHeader>

      <div className="mb-6 grid gap-3 sm:grid-cols-3 lg:max-w-2xl">
        <label className="text-sm" htmlFor="report-from">
          <span className="mb-1.5 block text-sm font-medium">From</span>
          <UIInput
            id="report-from"
            type="date"
            className="bg-white"
            value={filters.from}
            max={filters.to}
            onChange={(e) => change('from', e.target.value)}
          />
        </label>
        <label className="text-sm" htmlFor="report-to">
          <span className="mb-1.5 block text-sm font-medium">To</span>
          <UIInput
            id="report-to"
            type="date"
            className="bg-white"
            value={filters.to}
            min={filters.from}
            onChange={(e) => change('to', e.target.value)}
          />
        </label>
        <label className="text-sm" htmlFor="report-group-by">
          <span className="mb-1.5 block text-sm font-medium">Group by</span>
          <NativeSelect
            id="report-group-by"
            wrapperClassName="w-full"
            className="bg-white"
            value={filters.groupBy}
            onChange={(e) => change('groupBy', e.target.value)}
          >
            <option value="day">Day</option>
            <option value="week">Week</option>
            <option value="month">Month</option>
          </NativeSelect>
        </label>
      </div>

      {error && <LoadError message={error} onRetry={reload} />}
      {loading || !report ? (
        !error && <Skeleton className="h-80" />
      ) : (
        <>
          <p className="mb-3 text-xs text-gray-500">
            Counts every order in the range that was not cancelled.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Revenue" value={formatPrice(report.totals.revenue)} />
            <StatCard label="Orders" value={report.totals.orders} />
            <StatCard label="Items sold" value={report.totals.itemsSold} />
            <StatCard label="Average order" value={formatPrice(report.totals.averageOrderValue)} />
          </div>

          <Card asChild className="gap-0 m-0 mt-6 p-4">
            <figure aria-label="Revenue by period chart">
              {report.rows.length === 0 ? (
                <p className="py-16 text-center text-sm text-gray-500">No sales in this period.</p>
              ) : (
                <ResponsiveContainer
                  width="100%"
                  height={300}
                  initialDimension={{ width: 600, height: 300 }}
                >
                  <BarChart data={report.rows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="period" fontSize={12} />
                    <YAxis
                      fontSize={12}
                      width={70}
                      tickFormatter={(v) => v.toLocaleString('en-PK')}
                    />
                    <Tooltip formatter={(v) => formatPrice(v)} />
                    {/* radius = rounded top corners of each bar */}
                    <Bar dataKey="revenue" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </figure>
          </Card>

          <h2 className="mt-6 mb-3 text-lg">By period</h2>
          <DataTable
            caption="Sales by period"
            rows={report.rows}
            rowKey="period"
            emptyText="No data"
            columns={[
              { key: 'period', label: 'Period' },
              { key: 'orders', label: 'Orders' },
              { key: 'itemsSold', label: 'Items sold' },
              { key: 'revenue', label: 'Revenue', render: (r) => formatPrice(r.revenue) },
              {
                key: 'averageOrderValue',
                label: 'Average order',
                render: (r) => formatPrice(r.averageOrderValue),
              },
            ]}
          />

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <div>
              <h2 className="mb-3 text-lg">Sales by category</h2>
              <DataTable
                caption="Sales by category"
                rows={report.byCategory}
                rowKey="category"
                emptyText="No data"
                columns={[
                  { key: 'category', label: 'Category' },
                  { key: 'itemsSold', label: 'Items sold' },
                  { key: 'revenue', label: 'Revenue', render: (r) => formatPrice(r.revenue) },
                ]}
              />
            </div>
            <div>
              <h2 className="mb-3 text-lg">Top products</h2>
              <DataTable
                caption="Top products"
                rows={report.topProducts}
                emptyText="No data"
                columns={[
                  { key: 'name', label: 'Product' },
                  { key: 'sold', label: 'Sold' },
                  { key: 'revenue', label: 'Revenue', render: (r) => formatPrice(r.revenue) },
                ]}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
