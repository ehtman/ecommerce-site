/**
 * Page tests for the admin products list (/admin/products): table, filters, pagination, delete.
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { renderAdmin, spyRequests } from '../../helpers/admin';
import { server } from '../../msw/server';
import { fail, url } from '../../msw/handlers';

const table = () => screen.getByRole('table', { name: 'Products' });

describe('ProductsPage', () => {
  it('lists products with category, price, stock and status', async () => {
    renderAdmin('/admin/products');
    const row = (await screen.findByText('Ceramic Mug')).closest('tr');
    expect(within(row).getByText('Featured')).toBeInTheDocument();
    expect(within(row).getByText('HC-MUG-350')).toBeInTheDocument();
    expect(within(row).getByText('Mugs')).toBeInTheDocument();
    expect(within(row).getByText('Rs 1,200')).toBeInTheDocument();
    expect(within(row).getByText('3')).toHaveClass('text-danger'); // low stock is red
    expect(within(row).getByText('Active')).toBeInTheDocument();
    expect(within(row).getByRole('link', { name: 'Edit Ceramic Mug' })).toHaveAttribute(
      'href',
      '/admin/products/prod1/edit',
    );
    expect(screen.getByRole('link', { name: 'Add product' })).toHaveAttribute(
      'href',
      '/admin/products/new',
    );
  });

  it('shows skeleton rows while loading', async () => {
    renderAdmin('/admin/products');
    expect(await screen.findAllByTestId('skeleton-row')).toHaveLength(5);
    await screen.findByText('Ceramic Mug');
    expect(screen.queryByTestId('skeleton-row')).not.toBeInTheDocument();
  });

  it('pages through the results', async () => {
    const { user } = renderAdmin('/admin/products');
    await screen.findByText('Ceramic Mug');
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(await within(table()).findByText('Retired Kettle')).toBeInTheDocument();
    expect(within(table()).queryByText('Ceramic Mug')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    await user.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(await within(table()).findByText('Ceramic Mug')).toBeInTheDocument();
  });

  it('searches (debounced), filters by category and status, and resets to page 1', async () => {
    const calls = spyRequests('get', '/admin/products');
    const { user } = renderAdmin('/admin/products');
    await screen.findByText('Ceramic Mug');
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    await within(table()).findByText('Retired Kettle');

    await user.type(screen.getByLabelText('Search products'), 'pan');
    // ONE request for the whole word (debounce), back on page 1
    await waitFor(() =>
      expect(calls.filter((c) => c.query.search).map((c) => c.query)).toEqual([
        { search: 'pan', page: '1' },
      ]),
    );
    expect(await within(table()).findByText('Steel Pan')).toBeInTheDocument();
    expect(within(table()).queryByText('Ceramic Mug')).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText('Search products'));
    // The categories dropdown is filled from GET /admin/categories ("— Mugs" = a sub-category)
    await user.selectOptions(screen.getByLabelText('Category'), '— Mugs');
    await waitFor(() => expect(calls.at(-1).query).toEqual({ category: 'cat2', page: '1' }));

    await user.selectOptions(screen.getByLabelText('Status'), 'inactive');
    expect(await within(table()).findByText('Retired Kettle')).toBeInTheDocument();
    expect(calls.at(-1).query.status).toBe('inactive');
  });

  it('shows the empty state when nothing matches', async () => {
    const { user } = renderAdmin('/admin/products');
    await screen.findByText('Ceramic Mug');
    await user.type(screen.getByLabelText('Search products'), 'zzz');
    expect(await screen.findByText('No products found')).toBeInTheDocument();
  });

  it('asks before deleting; "Back" sends nothing', async () => {
    const calls = spyRequests('delete', '/products/:id');
    const { user } = renderAdmin('/admin/products');
    await user.click(await screen.findByRole('button', { name: 'Delete Ceramic Mug' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete “Ceramic Mug”?' });
    expect(dialog).toHaveTextContent('it will be deactivated instead');
    await user.click(within(dialog).getByRole('button', { name: 'Back' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('deletes after confirming and reloads the list', async () => {
    const deletes = spyRequests('delete', '/products/:id');
    const lists = spyRequests('get', '/admin/products');
    const { user } = renderAdmin('/admin/products');
    await user.click(await screen.findByRole('button', { name: 'Delete Steel Pan' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Product deleted')).toBeInTheDocument();
    expect(deletes[0].params.id).toBe('prod2');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(lists).toHaveLength(2)); // loaded again
  });

  it('shows the server message when a delete fails', async () => {
    server.use(http.delete(url('/products/:id'), () => fail(404, 'Product not found')));
    const { user } = renderAdmin('/admin/products');
    await user.click(await screen.findByRole('button', { name: 'Delete Ceramic Mug' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Product not found')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument(); // still open: try again or go back
  });

  it('shows a load error', async () => {
    server.use(http.get(url('/admin/products'), () => fail(500, 'Database is down')));
    renderAdmin('/admin/products');
    expect(await screen.findByRole('alert')).toHaveTextContent('Database is down');
  });
});
