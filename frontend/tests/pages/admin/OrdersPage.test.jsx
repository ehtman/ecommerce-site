/**
 * Page tests for /admin/orders (list + filters) and /admin/orders/:id (status transitions).
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { renderAdmin, spyRequests } from '../../helpers/admin';
import { server } from '../../msw/server';
import { fail, ok, url } from '../../msw/handlers';
import { okList } from '../../msw/handlers/admin';
import { orderDetail } from '../../msw/fixtures/admin';

// Serve the order detail with a different status (and its own "next status" options)
const orderWithStatus = (status, extra = {}) =>
  server.use(http.get(url('/orders/:id'), () => ok('Order', { ...orderDetail, status, ...extra })));

const statusOptions = () =>
  within(screen.getByLabelText('New status'))
    .getAllByRole('option')
    .map((o) => o.textContent);

describe('OrdersPage', () => {
  it('lists orders with customer, total, payment and status', async () => {
    renderAdmin('/admin/orders');
    const row = (await screen.findByRole('link', { name: 'SE-1001' })).closest('tr');
    expect(within(row).getByText('Ali Khan')).toBeInTheDocument();
    expect(within(row).getByText('ali@example.com')).toBeInTheDocument();
    expect(within(row).getByText('Rs 2,600')).toBeInTheDocument();
    expect(within(row).getByText('COD')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'SE-1001' })).toHaveAttribute(
      'href',
      '/admin/orders/ord1',
    );
  });

  it('shows the saved guest name and email on the order list', async () => {
    server.use(
      http.get(
        url('/admin/orders'),
        () =>
          okList([
            {
              ...orderDetail,
              user: undefined,
              customer: { name: 'Guest Customer', email: 'guest@example.com' },
              guestName: 'Guest Customer',
              guestEmail: 'guest@example.com',
            },
          ]),
      ),
    );
    renderAdmin('/admin/orders');
    const row = (await screen.findByRole('link', { name: 'SE-1001' })).closest('tr');
    expect(within(row).getByText('Guest Customer')).toBeInTheDocument();
    expect(within(row).getByText('guest@example.com')).toBeInTheDocument();
  });

  it('filters by status tab', async () => {
    const { user } = renderAdmin('/admin/orders');
    await screen.findByText('SE-1002');
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'pending' }));
    expect(screen.getByRole('button', { name: 'pending' })).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(screen.queryByText('SE-1002')).not.toBeInTheDocument());
    expect(await screen.findByText('SE-1001')).toBeInTheDocument();
  });

  it('sends the payment, date and search filters (empty ones are left out)', async () => {
    const calls = spyRequests('get', '/admin/orders');
    const { user } = renderAdmin('/admin/orders');
    await screen.findByText('SE-1001');
    expect(calls[0].query).toEqual({ page: '1' });
    await user.selectOptions(screen.getByLabelText('Payment status'), 'paid');
    await user.type(screen.getByLabelText('From date'), '2026-11-01');
    await user.type(screen.getByLabelText('To date'), '2026-11-30');
    await user.type(screen.getByLabelText('Search orders'), 'SE-1002');
    await waitFor(() =>
      expect(calls.at(-1).query).toEqual({
        paymentStatus: 'paid',
        from: '2026-11-01',
        to: '2026-11-30',
        search: 'SE-1002',
        page: '1',
      }),
    );
  });

  it('shows the empty state', async () => {
    server.use(http.get(url('/admin/orders'), () => okList([])));
    renderAdmin('/admin/orders');
    expect(await screen.findByText('No orders match these filters')).toBeInTheDocument();
  });

  it('shows a load error', async () => {
    server.use(http.get(url('/admin/orders'), () => fail(500, 'Could not load orders')));
    renderAdmin('/admin/orders');
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load orders');
  });
});

describe('OrderDetailPage (admin)', () => {
  it('shows items, totals, timeline, customer, address and payment', async () => {
    renderAdmin('/admin/orders/ord1');
    expect(await screen.findByRole('heading', { level: 1, name: 'SE-1001' })).toBeInTheDocument();
    expect(screen.getByText('Rs 1,200 × 2')).toBeInTheDocument();
    expect(screen.getByText('Rs 2,600')).toBeInTheDocument(); // total
    expect(screen.getByText('Please call before delivery')).toBeInTheDocument();
    expect(screen.getByText('Cash on Delivery', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View customer' })).toHaveAttribute(
      'href',
      '/admin/customers/665f1c2e9b1e8a0012345678',
    );
    expect(document.querySelector('address')).toHaveTextContent('House 1, Street 2');
  });

  it('shows saved guest contact details when no account is linked', async () => {
    server.use(
      http.get(
        url('/orders/:id'),
        () =>
          ok('Order', {
            ...orderDetail,
            user: null,
            guestName: 'Guest Customer',
            guestEmail: 'guest@example.com',
            customer: {
              name: 'Guest Customer',
              email: 'guest@example.com',
              phone: '03001234567',
            },
          }),
      ),
    );
    renderAdmin('/admin/orders/ord1');
    expect(await screen.findByText('Guest Customer')).toBeInTheDocument();
    expect(screen.getByText('guest@example.com')).toBeInTheDocument();
    expect(screen.getByText('03001234567')).toBeInTheDocument();
  });

  // Each status offers ONLY its allowed next statuses (same table as the server)
  it.each([
    ['pending', ['confirmed', 'cancelled']],
    ['confirmed', ['processing', 'cancelled']],
    ['processing', ['shipped', 'cancelled']],
    ['shipped', ['delivered']],
  ])('a %s order can only move to %j', async (status, next) => {
    orderWithStatus(status);
    renderAdmin('/admin/orders/ord1');
    await screen.findByLabelText('New status');
    expect(statusOptions()).toEqual(next);
  });

  it.each(['delivered', 'cancelled'])('a %s order cannot change any more', async (status) => {
    orderWithStatus(status);
    renderAdmin('/admin/orders/ord1');
    expect(
      await screen.findByText(`This order is ${status}. No further changes are possible.`),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('New status')).not.toBeInTheDocument();
  });

  it('confirms a pending order with an optional note and reloads it', async () => {
    const patches = spyRequests('patch', '/admin/orders/:id/status');
    const loads = spyRequests('get', '/orders/:id');
    const { user } = renderAdmin('/admin/orders/ord1');
    await user.type(await screen.findByLabelText('Note (optional)'), 'Packed today');
    await user.click(screen.getByRole('button', { name: 'Mark as confirmed' }));
    expect(await screen.findByText('Order marked as confirmed')).toBeInTheDocument();
    expect(patches[0].body).toEqual({ status: 'confirmed', note: 'Packed today' });
    await waitFor(() => expect(loads).toHaveLength(2));
  });

  it('cancelling uses a red button and asks for a reason', async () => {
    const patches = spyRequests('patch', '/admin/orders/:id/status');
    const { user } = renderAdmin('/admin/orders/ord1');
    await user.selectOptions(await screen.findByLabelText('New status'), 'cancelled');
    const button = screen.getByRole('button', { name: 'Mark as cancelled' });
    expect(button).toHaveClass('bg-danger');
    await user.type(screen.getByLabelText('Reason'), 'Out of stock');
    await user.click(button);
    await waitFor(() =>
      expect(patches[0].body).toEqual({ status: 'cancelled', note: 'Out of stock' }),
    );
  });

  it('requires a tracking number to ship', async () => {
    orderWithStatus('processing');
    const patches = spyRequests('patch', '/admin/orders/:id/status');
    const { user } = renderAdmin('/admin/orders/ord1');
    await screen.findByLabelText('New status'); // "shipped" is the first option
    await user.click(screen.getByRole('button', { name: 'Mark as shipped' }));
    expect(
      await screen.findByText('Tracking number is required to mark as shipped'),
    ).toBeInTheDocument();
    expect(patches).toHaveLength(0);

    await user.type(screen.getByLabelText('Tracking number'), 'TCS123');
    expect(
      screen.queryByText('Tracking number is required to mark as shipped'),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mark as shipped' }));
    await waitFor(() =>
      expect(patches[0].body).toEqual({ status: 'shipped', trackingNumber: 'TCS123' }),
    );
  });

  it('shows card payments, payment date and tracking number', async () => {
    orderWithStatus('shipped', {
      paymentMethod: 'CARD',
      paymentStatus: 'paid',
      paidAt: '2026-11-10T10:00:00.000Z',
      trackingNumber: 'TCS999',
    });
    renderAdmin('/admin/orders/ord1');
    expect(await screen.findByText('Card (Stripe)', { exact: false })).toBeInTheDocument();
    expect(screen.getByText(/Paid on 10 Nov 2026/)).toBeInTheDocument();
    expect(screen.getByText('TCS999')).toBeInTheDocument();
  });

  it('shows the server message when a change is refused', async () => {
    server.use(
      http.patch(url('/admin/orders/:id/status'), () =>
        fail(400, 'Cannot change status from pending to confirmed'),
      ),
    );
    const { user } = renderAdmin('/admin/orders/ord1');
    await user.click(await screen.findByRole('button', { name: 'Mark as confirmed' }));
    expect(
      await screen.findByText('Cannot change status from pending to confirmed'),
    ).toBeInTheDocument();
  });

  it('shows an error for an unknown order', async () => {
    server.use(http.get(url('/orders/:id'), () => fail(404, 'Order not found')));
    renderAdmin('/admin/orders/nope');
    expect(await screen.findByRole('alert')).toHaveTextContent('Order not found');
  });
});
