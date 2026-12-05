/**
 * Page tests for /admin/categories: the tree table, the add/edit dialog and delete.
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { renderAdmin, spyRequests } from '../../helpers/admin';
import { server } from '../../msw/server';
import { fail, url } from '../../msw/handlers';

describe('CategoriesPage', () => {
  it('shows parents first, each followed by its children', async () => {
    renderAdmin('/admin/categories');
    await screen.findByText('Kitchen');
    const rows = within(screen.getByRole('table', { name: 'Categories' })).getAllByRole('row');
    const names = rows.slice(1).map((r) => r.cells[0].textContent); // skip the header row
    expect(names).toEqual(['Kitchen', '— Mugs', 'Old stock']);
    expect(within(rows[3]).getByText('Hidden')).toBeInTheDocument();
  });

  it('validates the form and sends nothing while it is invalid', async () => {
    const calls = spyRequests('post', '/categories');
    const { user } = renderAdmin('/admin/categories');
    await user.click(await screen.findByRole('button', { name: 'Add category' }));
    const dialog = screen.getByRole('dialog', { name: 'Add category' });
    await user.type(within(dialog).getByLabelText('Name'), 'X');
    await user.clear(within(dialog).getByLabelText('Sort order'));
    await user.type(within(dialog).getByLabelText('Sort order'), '5000');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await within(dialog).findByText('Name must be 2–50 characters')).toBeInTheDocument();
    expect(within(dialog).getByText('Sort order must be at most 1000')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('creates a top-level category and reloads the list', async () => {
    const creates = spyRequests('post', '/categories');
    const lists = spyRequests('get', '/admin/categories');
    const { user } = renderAdmin('/admin/categories');
    await user.click(await screen.findByRole('button', { name: 'Add category' }));
    const dialog = screen.getByRole('dialog', { name: 'Add category' });
    // A sub-category can't be a parent (two levels max): only top-level options are offered
    const parentOptions = within(within(dialog).getByLabelText('Parent category'))
      .getAllByRole('option')
      .map((o) => o.textContent);
    expect(parentOptions).toEqual(['None (top level)', 'Kitchen', 'Old stock']);

    await user.type(within(dialog).getByLabelText('Name'), 'Garden');
    await user.type(within(dialog).getByLabelText('Description'), 'Outdoor things');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Category created')).toBeInTheDocument();
    expect(creates[0].body).toEqual({
      name: 'Garden',
      description: 'Outdoor things',
      parent: null, // '' → null = top level
      sortOrder: 0,
      isActive: true,
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(lists).toHaveLength(2));
  });

  it('edits a sub-category with its values filled in', async () => {
    const updates = spyRequests('put', '/categories/:id');
    const { user } = renderAdmin('/admin/categories');
    await user.click(await screen.findByRole('button', { name: 'Edit Mugs' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit category' });
    expect(within(dialog).getByLabelText('Name')).toHaveValue('Mugs');
    expect(within(dialog).getByLabelText('Parent category')).toHaveValue('cat1');
    await user.click(within(dialog).getByLabelText('Active'));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Category updated')).toBeInTheDocument();
    expect(updates[0].params.id).toBe('cat2');
    expect(updates[0].body).toMatchObject({ name: 'Mugs', parent: 'cat1', isActive: false });
  });

  it('closes the dialog with Cancel', async () => {
    const { user } = renderAdmin('/admin/categories');
    await user.click(await screen.findByRole('button', { name: 'Add category' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows a server field error under the name', async () => {
    server.use(
      http.post(url('/categories'), () =>
        fail(409, 'Category already exists', [{ field: 'name', message: 'Name is taken' }]),
      ),
    );
    const { user } = renderAdmin('/admin/categories');
    await user.click(await screen.findByRole('button', { name: 'Add category' }));
    const dialog = screen.getByRole('dialog', { name: 'Add category' });
    await user.type(within(dialog).getByLabelText('Name'), 'Kitchen');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await within(dialog).findByText('Name is taken')).toBeInTheDocument();
  });

  it('asks before deleting and shows why a delete was refused', async () => {
    server.use(
      http.delete(url('/categories/:id'), () =>
        fail(409, 'Cannot delete: 2 product(s) use this category'),
      ),
    );
    const { user } = renderAdmin('/admin/categories');
    await user.click(await screen.findByRole('button', { name: 'Delete Kitchen' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete “Kitchen”?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(
      await screen.findByText('Cannot delete: 2 product(s) use this category'),
    ).toBeInTheDocument();
  });

  it('deletes an empty category', async () => {
    const deletes = spyRequests('delete', '/categories/:id');
    const { user } = renderAdmin('/admin/categories');
    await user.click(await screen.findByRole('button', { name: 'Delete Old stock' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Category deleted')).toBeInTheDocument();
    expect(deletes[0].params.id).toBe('cat3');
  });

  it('shows a load error', async () => {
    server.use(http.get(url('/admin/categories'), () => fail(500, 'Server error')));
    renderAdmin('/admin/categories');
    expect(await screen.findByRole('alert')).toHaveTextContent('Server error');
  });
});
