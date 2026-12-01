/**
 * Page tests for the admin dashboard (/admin): KPIs, charts, tables, range picker, errors.
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { renderAdmin, spyRequests } from '../../helpers/admin';
import { server } from '../../msw/server';
import { fail, ok, url } from '../../msw/handlers';
import { admin } from '../../msw/fixtures';
import { stats } from '../../msw/fixtures/admin';

describe('DashboardPage', () => {
  it('greets the admin and shows the KPI cards', async () => {
    renderAdmin('/admin');
    expect(await screen.findByText(`Hello, ${admin.name}`)).toBeInTheDocument();
    expect(await screen.findByText('Rs 125,000')).toBeInTheDocument(); // revenue
    expect(screen.getByText('Customers (+5 new)')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument(); // orders
    // The low-stock card is a shortcut to the inventory page
    expect(screen.getByRole('link', { name: 'Low stock: 3 products' })).toHaveAttribute(
      'href',
      '/admin/inventory',
    );
  });

  it('draws the revenue and orders-by-status charts (recharts SVG)', async () => {
    renderAdmin('/admin');
    const revenue = await screen.findByRole('figure', { name: 'Revenue chart' });
    const byStatus = screen.getByRole('figure', { name: 'Orders by status chart' });
    // recharts renders an <svg class="recharts-surface"> per chart
    await waitFor(() => expect(revenue.querySelector('svg.recharts-surface')).not.toBeNull());
    await waitFor(() => expect(byStatus.querySelector('svg.recharts-surface')).not.toBeNull());
    expect(revenue.querySelector('.recharts-line')).not.toBeNull(); // the line itself
    // One legend entry per status. (The pie slices themselves animate in, and jsdom never
    // runs that animation, so the legend is the reliable thing to check.)
    await waitFor(() => expect(byStatus.querySelectorAll('.recharts-legend-item')).toHaveLength(2));
    expect(within(byStatus).getByText('pending')).toBeInTheDocument();
    expect(within(byStatus).getByText('delivered')).toBeInTheDocument();
  });

  it('lists recent orders (linking to the order) and top products', async () => {
    renderAdmin('/admin');
    const recent = await screen.findByRole('table', { name: 'Recent orders' });
    expect(within(recent).getByRole('link', { name: 'SE-1001' })).toHaveAttribute(
      'href',
      '/admin/orders/ord1',
    );
    const top = screen.getByRole('table', { name: 'Top products' });
    expect(within(top).getByText('Ceramic Mug')).toBeInTheDocument();
    expect(within(top).getByText('Rs 48,000')).toBeInTheDocument();
  });

  it('reloads the stats for the chosen date range', async () => {
    const calls = spyRequests('get', '/admin/dashboard/stats');
    const { user } = renderAdmin('/admin');
    await screen.findByText('Rs 125,000');
    expect(calls[0].query).toEqual({ range: '30d' }); // default: last 30 days
    await user.selectOptions(screen.getByLabelText('Date range'), '7d');
    await waitFor(() => expect(calls.at(-1).query).toEqual({ range: '7d' }));
  });

  it('explains empty charts instead of drawing nothing', async () => {
    server.use(
      http.get(url('/admin/dashboard/stats'), () =>
        ok('Dashboard stats', {
          ...stats,
          revenueSeries: [],
          ordersByStatus: [],
          recentOrders: [],
          topProducts: [],
        }),
      ),
    );
    renderAdmin('/admin');
    expect(await screen.findByText('No delivered orders in this period yet.')).toBeInTheDocument();
    expect(screen.getByText('No orders yet.')).toBeInTheDocument();
    expect(screen.getByText('No sales yet')).toBeInTheDocument();
  });

  it('shows a load error with "Try again"', async () => {
    let attempts = 0;
    server.use(
      http.get(url('/admin/dashboard/stats'), () => {
        attempts += 1;
        return attempts === 1 ? fail(500, 'Something went wrong') : ok('Dashboard stats', stats);
      }),
    );
    const { user } = renderAdmin('/admin');
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Rs 125,000')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
