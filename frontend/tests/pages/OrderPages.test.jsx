/**
 * Page tests for the order pages: /order-success/:id, /account/orders and
 * /account/orders/:id (list filters + pagination, detail timeline, cancel, pay now).
 * The mock API keeps 12 orders (tests/msw/fixtures/orders.js); resetOrdersDb() restores them.
 */
import { act, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { customer, loggedInAs } from '../msw/fixtures';
import { orderFail, orderOk, orderUrl, resetOrdersDb } from '../msw/handlers/orders';
import { STRIPE_URL, allOrders, makeOrder } from '../msw/fixtures/orders';
import { PAYMENT_POLL_INTERVAL_MS, PAYMENT_POLL_MAX_TRIES } from '../../src/utils/constants';

beforeEach(() => {
  resetOrdersDb();
  sessionStorage.clear();
});
afterEach(() => {
  vi.useRealTimers(); // the polling tests use fake timers
  vi.unstubAllGlobals(); // the "Pay now" test replaces window.location
  server.events.removeAllListeners();
});

const asCustomer = { preloadedState: loggedInAs(customer) };

// Serves ONE order for GET /orders/:id (lets a test change it between polls)
function serveOrder(getOrder) {
  server.use(http.get(orderUrl('/orders/:id'), () => orderOk('Order fetched', getOrder())));
}

// A list answer with pagination meta, like GET /orders/my
const listAnswer = (data, meta) => orderOk('Orders fetched', data, 200, meta);

// A card order that Stripe has not confirmed yet
const unpaidCard = makeOrder(50, { status: 'pending', paymentMethod: 'CARD' });

describe('OrderSuccessPage', () => {
  it('thanks the customer for a COD order and links to it', async () => {
    const order = allOrders[0];
    renderApp(`/order-success/${order._id}`, asCustomer);
    expect(
      await screen.findByRole('heading', { name: 'Thank you for your order!' }),
    ).toBeInTheDocument();
    expect(screen.getByText(order.orderNumber)).toBeInTheDocument();
    expect(screen.getByText('Rs 3,200')).toBeInTheDocument();
    expect(screen.getByText('Cash on Delivery')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View order' })).toHaveAttribute(
      'href',
      `/account/orders/${order._id}`,
    );
  });

  it('back from Stripe: waits for the webhook, polling until the order is paid', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true }); // real time still passes for the requests
    let current = unpaidCard;
    serveOrder(() => current);
    renderApp(`/order-success/${unpaidCard._id}`, asCustomer);
    expect(
      await screen.findByRole('heading', { name: 'Confirming your payment…' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Card (Stripe) · pending')).toBeInTheDocument();

    // The webhook arrives on the server → the next poll sees "paid"
    current = { ...unpaidCard, paymentStatus: 'paid', status: 'confirmed' };
    await act(() => vi.advanceTimersByTimeAsync(PAYMENT_POLL_INTERVAL_MS));
    expect(
      await screen.findByRole('heading', { name: 'Thank you for your order!' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Card (Stripe) · paid')).toBeInTheDocument();
  });

  it('gives up politely after the last poll (and survives a failed poll)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let calls = 0;
    server.use(
      http.get(orderUrl('/orders/:id'), () => {
        calls += 1;
        // the 2nd request (1st poll) fails; polling just continues
        return calls === 2 ? orderFail(500, 'Oops') : orderOk('Order fetched', unpaidCard);
      }),
    );
    renderApp(`/order-success/${unpaidCard._id}`, asCustomer);
    await screen.findByRole('heading', { name: 'Confirming your payment…' });
    for (let i = 0; i < PAYMENT_POLL_MAX_TRIES; i += 1) {
      await act(() => vi.advanceTimersByTimeAsync(PAYMENT_POLL_INTERVAL_MS));
    }
    expect(
      await screen.findByRole('heading', { name: 'Payment not confirmed yet' }),
    ).toBeInTheDocument();
    const callsWhenStopped = calls;
    await act(() => vi.advanceTimersByTimeAsync(PAYMENT_POLL_INTERVAL_MS * 3));
    expect(calls).toBe(callsWhenStopped); // the timer was cleared
  });

  it('says so when the card payment failed', async () => {
    serveOrder(() => ({ ...unpaidCard, paymentStatus: 'failed' }));
    renderApp(`/order-success/${unpaidCard._id}`, asCustomer);
    expect(await screen.findByRole('heading', { name: 'Payment failed' })).toBeInTheDocument();
  });

  it('shows the error for an unknown order', async () => {
    renderApp('/order-success/doesnotexist', asCustomer);
    expect(await screen.findByText('Order not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to my orders' })).toHaveAttribute(
      'href',
      '/account/orders',
    );
  });
});

describe('OrdersPage', () => {
  it('lists the first 10 orders with number, items, total and status', async () => {
    renderApp('/account/orders', asCustomer);
    expect(screen.getByTestId('orders-loading')).toBeInTheDocument(); // skeletons first
    expect(await screen.findByText(allOrders[0].orderNumber)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /SE-2611-/ })).toHaveLength(10);
    const first = screen.getByRole('link', { name: new RegExp(allOrders[0].orderNumber) });
    expect(first).toHaveAttribute('href', `/account/orders/${allOrders[0]._id}`);
    expect(within(first).getByText(/2 items · COD/)).toBeInTheDocument();
    expect(within(first).getByText(allOrders[0].status)).toBeInTheDocument();
    // The account tab is highlighted
    expect(screen.getByRole('link', { name: 'Orders' })).toHaveClass('bg-primary');
  });

  it('goes to page 2 and keeps the page in the URL', async () => {
    const { user } = renderApp('/account/orders', asCustomer);
    await screen.findByText(allOrders[0].orderNumber);
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText(allOrders[10].orderNumber)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /SE-2611-/ })).toHaveLength(2);
    expect(currentPath()).toBe('/account/orders?page=2');
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
  });

  it('filters by status (page resets to 1) and sends ?status= to the API', async () => {
    const seen = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'GET' && request.url.includes('/orders/my')) seen.push(request.url);
    });
    const { user } = renderApp('/account/orders?page=2', asCustomer);
    await screen.findByText(allOrders[10].orderNumber);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by status' }), 'shipped');
    await waitFor(() => expect(currentPath()).toBe('/account/orders?status=shipped'));
    const shipped = allOrders.filter((o) => o.status === 'shipped');
    expect(await screen.findByText(shipped[0].orderNumber)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /SE-2611-/ })).toHaveLength(shipped.length);
    expect(seen.at(-1)).toContain('status=shipped');
    expect(seen.at(-1)).toContain('page=1');
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
  });

  it('a page change keeps the status filter; "All statuses" clears it', async () => {
    const many = Array.from({ length: 11 }, (_, i) => makeOrder(200 + i, { status: 'pending' }));
    server.use(
      http.get(orderUrl('/orders/my'), ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page'));
        const data = page === 2 ? many.slice(10) : many.slice(0, 10);
        return listAnswer(data, { page, limit: 10, total: 11, pages: 2 });
      }),
    );
    const { user } = renderApp('/account/orders?status=pending', asCustomer);
    await screen.findByText(many[0].orderNumber);
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    await waitFor(() => expect(currentPath()).toBe('/account/orders?status=pending&page=2'));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by status' }), '');
    await waitFor(() => expect(currentPath()).toBe('/account/orders'));
  });

  it('ignores an unknown status in the URL', async () => {
    renderApp('/account/orders?status=hacked&page=abc', asCustomer);
    expect(await screen.findByText(allOrders[0].orderNumber)).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Filter by status' })).toHaveValue('');
  });

  it('shows an empty state (per filter) and an error toast', async () => {
    server.use(http.get(orderUrl('/orders/my'), () => orderFail(500, 'Server error')));
    renderApp('/account/orders?status=delivered', asCustomer);
    expect(await screen.findByText('Server error')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'No delivered orders' })).toBeInTheDocument();
  });

  it('shows "No orders yet" for a new customer', async () => {
    server.use(
      http.get(orderUrl('/orders/my'), () =>
        listAnswer([], { page: 1, limit: 10, total: 0, pages: 1 }),
      ),
    );
    renderApp('/account/orders', asCustomer);
    expect(await screen.findByRole('heading', { name: 'No orders yet' })).toBeInTheDocument();
  });
});

describe('OrderDetailPage', () => {
  it('shows items, totals, payment, address, note and the status timeline', async () => {
    const order = makeOrder(60, {
      status: 'shipped',
      note: 'Leave at the gate',
      trackingNumber: 'TCS123',
      coupon: { code: 'WELCOME10' },
      discountPrice: 300,
      totalPrice: 2900,
    });
    serveOrder(() => order);
    renderApp(`/account/orders/${order._id}`, asCustomer);
    expect(await screen.findByRole('heading', { name: order.orderNumber })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cotton Kurta' })).toHaveAttribute(
      'href',
      '/product/cotton-kurta',
    );
    expect(screen.getByText('Discount (WELCOME10)')).toBeInTheDocument();
    expect(screen.getByText('Leave at the gate')).toBeInTheDocument();
    expect(screen.getByText('TCS123')).toBeInTheDocument();
    expect(screen.getByText(/Blue Area/)).toBeInTheDocument();

    const timeline = screen.getByRole('list', { name: 'Order timeline' });
    const entries = within(timeline).getAllByRole('listitem');
    expect(entries).toHaveLength(2);
    expect(entries[0]).toHaveTextContent('pending');
    expect(entries[0]).toHaveTextContent(`by ${customer.name}`);
    expect(entries[0]).toHaveTextContent('Order placed');
    expect(entries[1]).toHaveTextContent('shipped');
    expect(entries[1]).toHaveTextContent('by store'); // admins are shown as "store"
    expect(entries[1]).toHaveAttribute('aria-current', 'step');
    // A shipped order can no longer be cancelled or paid
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pay now' })).not.toBeInTheDocument();
  });

  it('asks before cancelling; "Keep order" changes nothing', async () => {
    const order = allOrders.find((o) => o.status === 'pending');
    const { user } = renderApp(`/account/orders/${order._id}`, asCustomer);
    await user.click(await screen.findByRole('button', { name: 'Cancel order' }));
    expect(screen.getByRole('dialog', { name: 'Cancel this order?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Keep order' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel order' })).toBeInTheDocument(); // still cancellable
  });

  it('cancels with a reason after confirming: badge + timeline update', async () => {
    const order = allOrders.find((o) => o.status === 'confirmed');
    const bodies = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'PATCH') bodies.push(await request.clone().json());
    });
    const { user } = renderApp(`/account/orders/${order._id}`, asCustomer);
    await user.click(await screen.findByRole('button', { name: 'Cancel order' }));
    const dialog = screen.getByRole('dialog', { name: 'Cancel this order?' });
    await user.type(within(dialog).getByLabelText('Reason (optional)'), 'Ordered by mistake');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel order' }));

    expect(await screen.findByText('Order cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(bodies[0]).toEqual({ reason: 'Ordered by mistake' });
    const entries = within(screen.getByRole('list', { name: 'Order timeline' })).getAllByRole(
      'listitem',
    );
    expect(entries.at(-1)).toHaveTextContent('cancelled');
    expect(entries.at(-1)).toHaveTextContent('Ordered by mistake');
    expect(entries.at(-1)).toHaveAttribute('aria-current', 'step');
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
  });

  it('shows the server error when cancelling is refused', async () => {
    const order = allOrders.find((o) => o.status === 'pending');
    server.use(
      http.patch(orderUrl('/orders/:id/cancel'), () =>
        orderFail(400, 'Orders that are processing can no longer be cancelled'),
      ),
    );
    const { user } = renderApp(`/account/orders/${order._id}`, asCustomer);
    await user.click(await screen.findByRole('button', { name: 'Cancel order' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel order' }));
    expect(
      await screen.findByText('Orders that are processing can no longer be cancelled'),
    ).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument(); // still open, can go back
  });

  it('"Pay now" on an unpaid card order goes to Stripe', async () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { href: 'http://localhost:5173/', assign });
    serveOrder(() => unpaidCard);
    const { user } = renderApp(`/account/orders/${unpaidCard._id}`, asCustomer);
    await user.click(await screen.findByRole('button', { name: 'Pay now' }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith(STRIPE_URL));
  });

  it('"Pay now" shows the error when no payment page can be created', async () => {
    serveOrder(() => unpaidCard);
    server.use(
      http.post(orderUrl('/payments/checkout-session'), () =>
        orderFail(400, 'This order can no longer be paid'),
      ),
    );
    const { user } = renderApp(`/account/orders/${unpaidCard._id}`, asCustomer);
    await user.click(await screen.findByRole('button', { name: 'Pay now' }));
    expect(await screen.findByText('This order can no longer be paid')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pay now' })).toBeEnabled();
  });

  it('"Pay now" refuses a non-https payment URL', async () => {
    serveOrder(() => unpaidCard);
    server.use(
      http.post(orderUrl('/payments/checkout-session'), () =>
        orderOk('Checkout session created', { url: 'not a url' }),
      ),
    );
    const { user } = renderApp(`/account/orders/${unpaidCard._id}`, asCustomer);
    await user.click(await screen.findByRole('button', { name: 'Pay now' }));
    expect(await screen.findByText('Invalid payment link')).toBeInTheDocument();
  });

  it('shows "Order not found" with a way back', async () => {
    renderApp('/account/orders/doesnotexist', asCustomer);
    expect(await screen.findByText('Order not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to orders' })).toHaveAttribute(
      'href',
      '/account/orders',
    );
  });
});

describe('Order navigation', () => {
  it('the account menu links to "My orders"', async () => {
    const { user } = renderApp('/', asCustomer);
    await user.click(screen.getByRole('button', { name: customer.name }));
    await user.click(screen.getByRole('menuitem', { name: 'My orders' }));
    await waitFor(() => expect(currentPath()).toBe('/account/orders'));
  });

  it('the mobile menu links to "My orders"', async () => {
    const { user } = renderApp('/', asCustomer);
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    const drawer = screen.getByRole('navigation', { name: 'Mobile menu' });
    await user.click(within(drawer).getByRole('link', { name: 'My orders' }));
    await waitFor(() => expect(currentPath()).toBe('/account/orders'));
  });

  it('guests are sent to login from the order pages', async () => {
    renderApp('/account/orders');
    await waitFor(() => expect(currentPath()).toBe('/login?redirect=%2Faccount%2Forders'));
  });
});
