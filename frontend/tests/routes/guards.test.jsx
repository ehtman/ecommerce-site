/**
 * Route guard tests + app start-up (src/routes/guards.jsx and src/App.jsx).
 *
 * Each test opens a URL as a certain kind of visitor and checks WHERE they end up.
 * Remember: guards are a UX feature. The server still checks every request.
 */
import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';
import { ADMIN_TOKEN, CUSTOMER_TOKEN, admin, customer, loggedInAs } from '../msw/fixtures';
import { SESSION_ENDED_MESSAGE } from '../../src/api/sessionExpired';

describe('ProtectedRoute (customers only)', () => {
  it('sends a guest to /login and remembers where they wanted to go', async () => {
    renderApp('/account/profile?tab=1');
    await waitFor(() =>
      expect(currentPath()).toBe('/login?redirect=%2Faccount%2Fprofile%3Ftab%3D1'),
    );
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('sends an admin to the admin panel', async () => {
    renderApp('/account/profile', { preloadedState: loggedInAs(admin) });
    await waitFor(() => expect(currentPath()).toBe('/admin'));
  });

  it('lets a customer in', () => {
    renderApp('/account/profile', { preloadedState: loggedInAs(customer) });
    expect(screen.getByRole('heading', { name: 'Profile details' })).toBeInTheDocument();
  });
});

describe('AdminRoute (admins only)', () => {
  it('sends a guest to the admin login', async () => {
    renderApp('/admin');
    await waitFor(() => expect(currentPath()).toBe('/admin/login'));
    expect(await screen.findByRole('heading', { name: 'ShopEase Admin' })).toBeInTheDocument();
  });

  it('sends a customer back to the store', async () => {
    renderApp('/admin', { preloadedState: loggedInAs(customer) });
    await waitFor(() => expect(currentPath()).toBe('/'));
  });
});

describe('GuestRoute (logged-out visitors only)', () => {
  it('sends a logged-in customer from /login to the home page', async () => {
    renderApp('/login', { preloadedState: loggedInAs(customer) });
    await waitFor(() => expect(currentPath()).toBe('/'));
  });

  it('…or to a safe ?redirect target', async () => {
    renderApp('/register?redirect=%2Faccount%2Fprofile', { preloadedState: loggedInAs(customer) });
    await waitFor(() => expect(currentPath()).toBe('/account/profile'));
  });

  it('sends a logged-in admin from /admin/login to /admin', async () => {
    renderApp('/admin/login', { preloadedState: loggedInAs(admin) });
    await waitFor(() => expect(currentPath()).toBe('/admin'));
  });
});

describe('App start-up with a saved token', () => {
  it('shows a spinner while checking, then restores the session (no redirect to login)', async () => {
    localStorage.setItem('token', CUSTOMER_TOKEN);
    renderApp('/account/profile');
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Profile details' })).toBeInTheDocument();
    expect(currentPath()).toBe('/account/profile');
  });

  it('restores an admin session on /admin', async () => {
    localStorage.setItem('token', ADMIN_TOKEN);
    renderApp('/admin');
    expect(await screen.findByText(`Hello, ${admin.name}`)).toBeInTheDocument();
  });

  it('drops an expired token and shows the login page', async () => {
    localStorage.setItem('token', 'expired-token');
    const { store } = renderApp('/account/profile');
    await waitFor(() => expect(currentPath()).toMatch(/^\/login\?redirect=/));
    expect(store.getState().auth.token).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
    // The 401 came from the saved token → the user is told why
    expect(await screen.findByText(SESSION_ENDED_MESSAGE)).toBeInTheDocument();
  });
});

describe('Session ends while using the app', () => {
  it('logs out on a 401 and shows one "session ended" toast', async () => {
    server.use(
      http.post(url('/auth/resend-verification'), () =>
        fail(401, 'Password was changed, please log in again'),
      ),
    );
    const { user, store } = renderApp('/', {
      preloadedState: loggedInAs({ ...customer, isEmailVerified: false }),
    });
    await user.click(screen.getByRole('button', { name: 'Resend email' }));
    expect(await screen.findByText(SESSION_ENDED_MESSAGE)).toBeInTheDocument();
    expect(store.getState().auth.user).toBeNull();
    expect(screen.getByRole('link', { name: 'Login' })).toBeInTheDocument();
  });
});
