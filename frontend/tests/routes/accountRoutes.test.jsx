/**
 * Route tests for the account pages of branch 12: /account/addresses behind ProtectedRoute,
 * the AccountLayout tabs, and what happens when the token dies while on an account page.
 */
import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';
import { resetAccountDb } from '../msw/handlers/account';
import { admin, customer, loggedInAs } from '../msw/fixtures';
import { SESSION_ENDED_MESSAGE } from '../../src/api/sessionExpired';

beforeEach(() => resetAccountDb());

describe('/account/addresses guard', () => {
  it('sends a guest to /login and remembers the page', async () => {
    renderApp('/account/addresses');
    await waitFor(() => expect(currentPath()).toBe('/login?redirect=%2Faccount%2Faddresses'));
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('sends an admin to the admin panel', async () => {
    renderApp('/account/addresses', { preloadedState: loggedInAs(admin) });
    await waitFor(() => expect(currentPath()).toBe('/admin'));
  });

  it('lets a customer in', async () => {
    renderApp('/account/addresses', { preloadedState: loggedInAs(customer) });
    expect(await screen.findByRole('heading', { name: 'Saved addresses' })).toBeInTheDocument();
  });
});

describe('AccountLayout tabs (branches 12, 14, 15)', () => {
  it('shows exactly Profile, Addresses, Orders and Wishlist, and switches between them', async () => {
    const { user } = renderApp('/account/profile', { preloadedState: loggedInAs(customer) });
    const nav = screen.getByRole('navigation', { name: 'Account' });
    const links = nav.querySelectorAll('a');
    expect([...links].map((a) => a.textContent.trim())).toEqual([
      'Profile',
      'Addresses',
      'Orders',
      'Wishlist',
    ]);

    await user.click(screen.getByRole('link', { name: 'Addresses' }));
    expect(currentPath()).toBe('/account/addresses');
    expect(await screen.findByRole('heading', { name: 'Saved addresses' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Addresses' })).toHaveClass('bg-primary');
    expect(screen.getByRole('link', { name: 'Profile' })).not.toHaveClass('bg-primary');
  });
});

describe('expired token on an account page', () => {
  it('logs out with the "session ended" message and goes to /login', async () => {
    server.use(http.get(url('/addresses'), () => fail(401, 'Not authorized, token failed')));
    const { store } = renderApp('/account/addresses', { preloadedState: loggedInAs(customer) });
    expect(await screen.findByText(SESSION_ENDED_MESSAGE)).toBeInTheDocument();
    await waitFor(() => expect(currentPath()).toBe('/login?redirect=%2Faccount%2Faddresses'));
    expect(store.getState().auth.token).toBeNull();
  });
});
