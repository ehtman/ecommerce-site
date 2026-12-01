/**
 * Page tests for /admin/customers (list + filters) and /admin/customers/:id (activate/deactivate).
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { renderAdmin, spyRequests } from '../../helpers/admin';
import { server } from '../../msw/server';
import { fail, ok, url } from '../../msw/handlers';
import { customerDetail } from '../../msw/fixtures/admin';

const CUSTOMER_URL = `/admin/customers/${customerDetail.user._id}`;

describe('CustomersPage', () => {
  it('lists customers with orders, spending and status', async () => {
    renderAdmin('/admin/customers');
    const ali = (await screen.findByRole('link', { name: 'Ali Khan' })).closest('tr');
    expect(within(ali).getByText('Rs 5,200')).toBeInTheDocument();
    expect(within(ali).getByText('Active')).toBeInTheDocument();
    const sara = screen.getByRole('link', { name: 'Sara Ahmed' }).closest('tr');
    expect(within(sara).getByText('Unverified')).toBeInTheDocument();
    expect(within(sara).getByText('Deactivated')).toBeInTheDocument();
  });

  it('filters by status and searches (debounced)', async () => {
    const calls = spyRequests('get', '/admin/users');
    const { user } = renderAdmin('/admin/customers');
    await screen.findByText('Sara Ahmed');
    await user.selectOptions(screen.getByLabelText('Status'), 'inactive');
    await waitFor(() => expect(screen.queryByText('Ali Khan')).not.toBeInTheDocument());
    expect(await screen.findByText('Sara Ahmed')).toBeInTheDocument();
    expect(calls.at(-1).query).toEqual({ page: '1', status: 'inactive' });

    await user.type(screen.getByLabelText('Search customers'), 'sara');
    await waitFor(() =>
      expect(calls.at(-1).query).toEqual({ page: '1', status: 'inactive', search: 'sara' }),
    );
  });

  it('shows a load error', async () => {
    server.use(http.get(url('/admin/users'), () => fail(500, 'Could not load customers')));
    renderAdmin('/admin/customers');
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load customers');
  });
});

describe('CustomerDetailPage', () => {
  it("shows the customer's details and orders", async () => {
    renderAdmin(CUSTOMER_URL);
    expect(await screen.findByRole('heading', { level: 1, name: 'Ali Khan' })).toBeInTheDocument();
    expect(screen.getByText('03001234567')).toBeInTheDocument();
    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Orders (2)' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'SE-1002' })).toHaveAttribute(
      'href',
      '/admin/orders/ord2',
    );
  });

  it('asks before deactivating; "Back" sends nothing', async () => {
    const calls = spyRequests('patch', '/admin/users/:id/status');
    const { user } = renderAdmin(CUSTOMER_URL);
    await user.click(await screen.findByRole('button', { name: 'Deactivate' }));
    const dialog = screen.getByRole('dialog', { name: 'Deactivate this customer?' });
    expect(dialog).toHaveTextContent('They will be logged out');
    await user.click(within(dialog).getByRole('button', { name: 'Back' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('deactivates after confirming and reloads the customer', async () => {
    const patches = spyRequests('patch', '/admin/users/:id/status');
    const loads = spyRequests('get', '/admin/users/:id');
    const { user } = renderAdmin(CUSTOMER_URL);
    await user.click(await screen.findByRole('button', { name: 'Deactivate' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Deactivate' }),
    );
    expect(await screen.findByText('Customer deactivated')).toBeInTheDocument();
    expect(patches[0].body).toEqual({ isActive: false });
    await waitFor(() => expect(loads).toHaveLength(2));
  });

  it('offers "Activate" for a deactivated customer', async () => {
    server.use(
      http.get(url('/admin/users/:id'), () =>
        ok('Customer', { ...customerDetail, user: { ...customerDetail.user, isActive: false } }),
      ),
    );
    const patches = spyRequests('patch', '/admin/users/:id/status');
    const { user } = renderAdmin(CUSTOMER_URL);
    await user.click(await screen.findByRole('button', { name: 'Activate' }));
    const dialog = screen.getByRole('dialog', { name: 'Activate this customer?' });
    expect(dialog).toHaveTextContent('They will be able to log in again.');
    await user.click(within(dialog).getByRole('button', { name: 'Activate' }));
    expect(await screen.findByText('Customer activated')).toBeInTheDocument();
    expect(patches[0].body).toEqual({ isActive: true });
  });

  it('shows the server message when the change fails', async () => {
    server.use(http.patch(url('/admin/users/:id/status'), () => fail(404, 'User not found')));
    const { user } = renderAdmin(CUSTOMER_URL);
    await user.click(await screen.findByRole('button', { name: 'Deactivate' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Deactivate' }),
    );
    expect(await screen.findByText('User not found')).toBeInTheDocument();
  });

  it('shows an error for an unknown customer', async () => {
    server.use(http.get(url('/admin/users/:id'), () => fail(404, 'User not found')));
    renderAdmin('/admin/customers/nope');
    expect(await screen.findByRole('alert')).toHaveTextContent('User not found');
  });
});
