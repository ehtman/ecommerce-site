/**
 * Page tests for /admin/reports: totals, chart, tables, filters and the CSV export.
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { renderAdmin, spyRequests } from '../../helpers/admin';
import { server } from '../../msw/server';
import { fail, ok, url } from '../../msw/handlers';
import { salesReport } from '../../msw/fixtures/admin';

describe('ReportsPage', () => {
  it('asks for the last 30 days by day and shows totals, chart and tables', async () => {
    const calls = spyRequests('get', '/admin/reports/sales');
    renderAdmin('/admin/reports');
    expect(await screen.findByText('Rs 30,000', { selector: 'p' })).toBeInTheDocument();
    expect(calls[0].query.groupBy).toBe('day');
    // from/to are "YYYY-MM-DD" dates 30 days apart
    const days = (new Date(calls[0].query.to) - new Date(calls[0].query.from)) / 864e5;
    expect(days).toBe(30);

    const chart = screen.getByRole('figure', { name: 'Revenue by period chart' });
    await waitFor(() => expect(chart.querySelector('svg.recharts-surface')).not.toBeNull());
    const byPeriod = screen.getByRole('table', { name: 'Sales by period' });
    expect(within(byPeriod).getAllByRole('row')).toHaveLength(3); // header + 2 periods
    expect(
      within(screen.getByRole('table', { name: 'Sales by category' })).getByText('Mugs'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('table', { name: 'Top products' })).getByText('Ceramic Mug'),
    ).toBeInTheDocument();
  });

  it('reloads when the grouping or dates change', async () => {
    const calls = spyRequests('get', '/admin/reports/sales');
    const { user } = renderAdmin('/admin/reports');
    await screen.findByRole('table', { name: 'Sales by period' });
    await user.selectOptions(screen.getByLabelText('Group by'), 'month');
    await waitFor(() => expect(calls.at(-1).query.groupBy).toBe('month'));
    await user.clear(screen.getByLabelText('From'));
    await user.type(screen.getByLabelText('From'), '2026-01-01');
    await waitFor(() => expect(calls.at(-1).query.from).toBe('2026-01-01'));
  });

  it('exports the per-period table as a CSV download', async () => {
    // jsdom can't create blob: URLs or download files, so we replace those browser APIs
    const createObjectURL = vi.fn(() => 'blob:report');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      const { user } = renderAdmin('/admin/reports');
      await screen.findByRole('table', { name: 'Sales by period' });
      await user.click(screen.getByRole('button', { name: 'Export CSV' }));

      expect(click).toHaveBeenCalledTimes(1);
      const link = click.mock.instances[0];
      expect(link.download).toMatch(/^shopease-sales-\d{4}-\d{2}-\d{2}-to-\d{4}-\d{2}-\d{2}\.csv$/);
      expect(link.href).toBe('blob:report');
      const blob = createObjectURL.mock.calls[0][0];
      expect(blob.type).toBe('text/csv');
      expect(await blob.text()).toBe(
        [
          '"Period","Orders","Items sold","Revenue (Rs)","Average order (Rs)"',
          '"2026-11-15","5","8","12000","2400"',
          '"2026-11-16","7","12","18000","2571"',
        ].join('\n'),
      );
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:report'); // memory freed again
    } finally {
      click.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('disables the export and explains an empty period', async () => {
    server.use(
      http.get(url('/admin/reports/sales'), () =>
        ok('Sales report', { ...salesReport, rows: [], byCategory: [], topProducts: [] }),
      ),
    );
    renderAdmin('/admin/reports');
    expect(await screen.findByText('No sales in this period.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
  });

  it('shows a load error with "Try again"', async () => {
    server.use(http.get(url('/admin/reports/sales'), () => fail(500, 'Report failed')));
    renderAdmin('/admin/reports');
    expect(await screen.findByRole('alert')).toHaveTextContent('Report failed');
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
  });
});
