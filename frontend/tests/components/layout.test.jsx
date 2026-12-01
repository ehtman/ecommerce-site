/**
 * Component tests for the Navbar, UnverifiedBanner, Footer and the layouts.
 * They need Redux + Router, so they use renderWithProviders / renderApp.
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import Navbar from '../../src/components/layout/Navbar';
import UnverifiedBanner from '../../src/components/layout/UnverifiedBanner';
import Footer from '../../src/components/layout/Footer';
import { currentPath, renderApp, renderWithProviders } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';
import { admin, customer, loggedInAs, unverifiedCustomer } from '../msw/fixtures';

describe('Navbar', () => {
  it('shows Login and Register to guests', () => {
    renderWithProviders(<Navbar />);
    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Register' })).toHaveAttribute('href', '/register');
  });

  it('opens the account menu of a customer with "My account"', async () => {
    const { user } = renderWithProviders(<Navbar />, { preloadedState: loggedInAs(customer) });
    const toggle = screen.getByRole('button', { name: customer.name });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const menu = screen.getByRole('menu');
    await user.click(within(menu).getByRole('menuitem', { name: 'My account' }));
    expect(currentPath()).toBe('/account/profile');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument(); // closed after the click
  });

  it('shows "Admin panel" to admins', async () => {
    const { user } = renderWithProviders(<Navbar />, { preloadedState: loggedInAs(admin) });
    await user.click(screen.getByRole('button', { name: admin.name }));
    await user.click(screen.getByRole('menuitem', { name: 'Admin panel' }));
    expect(currentPath()).toBe('/admin');
  });

  it('logs out: token removed and back to the home page', async () => {
    localStorage.setItem('token', 'customer-token');
    const { user, store } = renderWithProviders(<Navbar />, {
      route: '/account/profile',
      preloadedState: loggedInAs(customer),
    });
    await user.click(screen.getByRole('button', { name: customer.name }));
    await user.click(screen.getByRole('menuitem', { name: 'Logout' }));
    await waitFor(() => expect(currentPath()).toBe('/'));
    expect(store.getState().auth.user).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
    expect(screen.getByRole('link', { name: 'Login' })).toBeInTheDocument();
  });

  it('opens and closes the mobile menu (guest)', async () => {
    const { user, store } = renderWithProviders(<Navbar />);
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(store.getState().ui.mobileMenuOpen).toBe(true);
    const drawer = screen.getByRole('navigation', { name: 'Mobile menu' });
    await user.click(within(drawer).getByRole('link', { name: 'Register' }));
    expect(currentPath()).toBe('/register');
    expect(screen.queryByRole('navigation', { name: 'Mobile menu' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    await user.click(screen.getByRole('button', { name: 'Close menu' }));
    expect(store.getState().ui.mobileMenuOpen).toBe(false);
  });

  it('mobile menu shows account links and logout for logged-in users', async () => {
    const { user, store } = renderWithProviders(<Navbar />, {
      preloadedState: loggedInAs(admin),
    });
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    const drawer = screen.getByRole('navigation', { name: 'Mobile menu' });
    expect(within(drawer).getByRole('link', { name: 'Admin panel' })).toHaveAttribute(
      'href',
      '/admin',
    );
    await user.click(within(drawer).getByRole('button', { name: 'Logout' }));
    await waitFor(() => expect(store.getState().auth.user).toBeNull());
  });
});

describe('UnverifiedBanner', () => {
  it.each([
    ['a guest', undefined],
    ['a verified customer', loggedInAs(customer)],
    ['an admin', loggedInAs({ ...admin, isEmailVerified: false })],
  ])('is hidden for %s', (_label, preloadedState) => {
    renderWithProviders(<UnverifiedBanner />, { preloadedState });
    expect(screen.queryByText(/please verify your email/i)).not.toBeInTheDocument();
  });

  it('lets an unverified customer resend the email', async () => {
    const { user } = renderWithProviders(<UnverifiedBanner />, {
      preloadedState: loggedInAs(unverifiedCustomer),
    });
    expect(screen.getByText(/please verify your email \(ali@example.com\)/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Resend email' }));
    expect(await screen.findByText('Verification email sent')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Resend email' })).toBeEnabled();
  });

  it('shows the server error (e.g. rate limit)', async () => {
    server.use(
      http.post(url('/auth/resend-verification'), () =>
        fail(429, 'Too many email requests, please try again later'),
      ),
    );
    const { user } = renderWithProviders(<UnverifiedBanner />, {
      preloadedState: loggedInAs(unverifiedCustomer),
    });
    await user.click(screen.getByRole('button', { name: 'Resend email' }));
    expect(
      await screen.findByText('Too many email requests, please try again later'),
    ).toBeInTheDocument();
  });
});

describe('Footer', () => {
  it('shows the current year', () => {
    renderWithProviders(<Footer />);
    expect(
      screen.getByText(new RegExp(`© ${new Date().getFullYear()} ShopEase`)),
    ).toBeInTheDocument();
  });
});

describe('AdminLayout', () => {
  it('shows the admin name, toggles the sidebar and logs out to /admin/login', async () => {
    const { user, store } = renderApp('/admin', { preloadedState: loggedInAs(admin) });
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveClass('bg-primary'); // active

    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    await user.click(screen.getByRole('button', { name: 'Close menu' }));

    await user.click(screen.getByRole('button', { name: 'Logout' }));
    await waitFor(() => expect(currentPath()).toBe('/admin/login'));
    expect(store.getState().auth.user).toBeNull();
  });

  it('shows the 404 page for unknown admin URLs', async () => {
    renderApp('/admin/nope', { preloadedState: loggedInAs(admin) });
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});

describe('AccountLayout', () => {
  it('/account redirects to the Profile tab', async () => {
    renderApp('/account', { preloadedState: loggedInAs(customer) });
    await waitFor(() => expect(currentPath()).toBe('/account/profile'));
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveClass('bg-primary');
  });
});
