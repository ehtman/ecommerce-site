/**
 * Admin routes (branch 17): every admin page is behind AdminRoute, lazy-loaded, and reachable
 * from the sidebar.
 */
import { screen, waitFor, within } from '@testing-library/react';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { renderAdmin } from '../helpers/admin';
import { customer, loggedInAs } from '../msw/fixtures';

// URL → the page heading it must show
const ADMIN_PAGES = [
  ['/admin/products', 'Products'],
  ['/admin/products/new', 'Add product'],
  ['/admin/products/prod1/edit', 'Edit product'],
  ['/admin/categories', 'Categories'],
  ['/admin/inventory', 'Inventory'],
  ['/admin/orders', 'Orders'],
  ['/admin/orders/ord1', 'SE-1001'],
  ['/admin/customers', 'Customers'],
  ['/admin/customers/665f1c2e9b1e8a0012345678', 'Ali Khan'],
  ['/admin/reviews', 'Reviews'],
  ['/admin/coupons', 'Coupons'],
  ['/admin/reports', 'Sales report'],
];

describe('Admin routes', () => {
  it.each(ADMIN_PAGES)('%s opens the "%s" page for an admin', async (route, heading) => {
    renderAdmin(route);
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
  });

  it.each(ADMIN_PAGES)('%s sends a customer back to the store', async (route) => {
    renderApp(route, { preloadedState: loggedInAs(customer) });
    await waitFor(() => expect(currentPath()).toBe('/'));
  });

  it('sends a guest to the admin login', async () => {
    renderApp('/admin/orders');
    await waitFor(() => expect(currentPath()).toBe('/admin/login'));
  });
});

describe('AdminLayout sidebar', () => {
  it('lists every admin section', async () => {
    renderAdmin('/admin');
    const nav = screen.getByRole('navigation', { name: 'Admin' });
    const labels = within(nav)
      .getAllByRole('link')
      .map((a) => a.textContent.trim());
    expect(labels).toEqual([
      'Dashboard',
      'Products',
      'Categories',
      'Inventory',
      'Orders',
      'Customers',
      'Reviews',
      'Coupons',
      'Reports',
    ]);
    await screen.findByText('Rs 125,000'); // let the dashboard finish loading
  });

  it('navigates and highlights the current section (also on its sub-pages)', async () => {
    const { user } = renderAdmin('/admin');
    const nav = screen.getByRole('navigation', { name: 'Admin' });
    await user.click(within(nav).getByRole('link', { name: 'Coupons' }));
    expect(await screen.findByRole('heading', { name: 'Coupons' })).toBeInTheDocument();
    expect(currentPath()).toBe('/admin/coupons');
    expect(within(nav).getByRole('link', { name: 'Coupons' })).toHaveClass('bg-primary');
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).not.toHaveClass('bg-primary');
  });

  it('keeps "Products" active on the product form', async () => {
    renderAdmin('/admin/products/new');
    await screen.findByRole('heading', { name: 'Add product' });
    const nav = screen.getByRole('navigation', { name: 'Admin' });
    expect(within(nav).getByRole('link', { name: 'Products' })).toHaveClass('bg-primary');
  });
});
