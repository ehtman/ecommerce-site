/**
 * Page tests for /admin/inventory: stock list, the adjust dialog (validation, history) and search.
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { renderAdmin, spyRequests } from '../../helpers/admin';
import { server } from '../../msw/server';
import { fail, url } from '../../msw/handlers';

async function openAdjust(user, name = 'Ceramic Mug') {
  await user.click(await screen.findByRole('button', { name: `Adjust stock of ${name}` }));
  return screen.getByRole('dialog', { name: `Stock: ${name}` });
}

describe('InventoryPage', () => {
  it('asks for active products, lowest stock first, with coloured badges', async () => {
    const calls = spyRequests('get', '/admin/products');
    renderAdmin('/admin/inventory');
    const mugRow = (await screen.findByText('Ceramic Mug')).closest('tr');
    expect(calls[0].query).toEqual({ sort: 'stock', page: '1', status: 'active' });
    expect(within(mugRow).getByText('3')).toHaveClass('bg-red-100'); // ≤ 5
    const panRow = screen.getByText('Steel Pan').closest('tr');
    expect(within(panRow).getByText('12')).toHaveClass('bg-amber-100'); // ≤ 15
  });

  it('shows the current stock and the history (newest first) in the dialog', async () => {
    const { user } = renderAdmin('/admin/inventory');
    const dialog = await openAdjust(user);
    expect(dialog).toHaveTextContent('Current stock: 3');
    const history = await within(dialog).findByRole('list', { name: 'Stock history' });
    const items = within(history).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('-7Damaged in store');
    expect(items[1]).toHaveTextContent('+10Initial stock');
  });

  it('validates the change and the reason without sending anything', async () => {
    const calls = spyRequests('patch', '/products/:id/stock');
    const { user } = renderAdmin('/admin/inventory');
    const dialog = await openAdjust(user);
    await user.type(within(dialog).getByLabelText('Change'), '0');
    await user.type(within(dialog).getByLabelText('Reason'), 'ab');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await within(dialog).findByText('A change of 0 does nothing')).toBeInTheDocument();
    expect(within(dialog).getByText('Reason must be 3–100 characters')).toBeInTheDocument();

    // "Set" mode: the label changes and a negative amount is refused
    await user.selectOptions(within(dialog).getByLabelText('Mode'), 'set');
    await user.clear(within(dialog).getByLabelText('New stock'));
    await user.type(within(dialog).getByLabelText('New stock'), '-2');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await within(dialog).findByText('New stock cannot be negative')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('adjusts the stock, closes the dialog and reloads', async () => {
    const patches = spyRequests('patch', '/products/:id/stock');
    const lists = spyRequests('get', '/admin/products');
    const { user } = renderAdmin('/admin/inventory');
    const dialog = await openAdjust(user);
    await user.type(within(dialog).getByLabelText('Change'), '10');
    await user.type(within(dialog).getByLabelText('Reason'), 'New shipment arrived');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Stock is now 13')).toBeInTheDocument();
    expect(patches[0].body).toEqual({ mode: 'adjust', value: 10, reason: 'New shipment arrived' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(lists).toHaveLength(2));
  });

  it("shows the server's field message when the change is refused", async () => {
    server.use(
      http.patch(url('/products/:id/stock'), () =>
        fail(400, 'Validation failed', [{ field: 'value', message: 'Stock cannot go below 0' }]),
      ),
    );
    const { user } = renderAdmin('/admin/inventory');
    const dialog = await openAdjust(user);
    await user.type(within(dialog).getByLabelText('Change'), '-50');
    await user.type(within(dialog).getByLabelText('Reason'), 'Stock count');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Stock cannot go below 0')).toBeInTheDocument();
  });

  it('closes the dialog with Cancel', async () => {
    const { user } = renderAdmin('/admin/inventory');
    const dialog = await openAdjust(user);
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('searches (debounced)', async () => {
    const calls = spyRequests('get', '/admin/products');
    const { user } = renderAdmin('/admin/inventory');
    await screen.findByText('Ceramic Mug');
    await user.type(screen.getByLabelText('Search products'), 'mug');
    await waitFor(() => expect(calls.at(-1).query.search).toBe('mug'));
    await waitFor(() => expect(screen.queryByText('Steel Pan')).not.toBeInTheDocument());
    expect(screen.getByText('Ceramic Mug')).toBeInTheDocument();
  });
});
