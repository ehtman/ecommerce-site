/**
 * Page tests for the simple pages: Home (placeholder), Profile (placeholder), NotFound and
 * the admin dashboard greeting (the placeholder became the real dashboard in branch 17).
 */
import { screen, waitFor, within } from '@testing-library/react';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { admin, customer, loggedInAs, unverifiedCustomer } from '../msw/fixtures';

describe('HomePage', () => {
  it('invites guests to create an account and previews the product grid', () => {
    renderApp('/');
    expect(
      screen.getByRole('heading', { name: 'Everything you love, delivered to your door.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/register',
    );
    expect(screen.getAllByTestId('card-skeleton')).toHaveLength(4);
  });

  it('greets a logged-in customer and links to the account', () => {
    renderApp('/', { preloadedState: loggedInAs(customer) });
    expect(screen.getByRole('heading', { name: `Welcome, ${customer.name}!` })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to my account' })).toHaveAttribute(
      'href',
      '/account/profile',
    );
  });

  it('links an admin to the admin panel', () => {
    renderApp('/', { preloadedState: loggedInAs(admin) });
    expect(screen.getByRole('link', { name: 'Open admin panel' })).toHaveAttribute(
      'href',
      '/admin',
    );
  });
});

describe('ProfilePage (placeholder)', () => {
  it('shows the account details', () => {
    renderApp('/account/profile', { preloadedState: loggedInAs(customer) });
    expect(screen.getByRole('heading', { name: 'My account' })).toBeInTheDocument();
    expect(screen.getByText(customer.email)).toBeInTheDocument();
    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.getByText('Signs in with').parentElement).toHaveTextContent('Email');
    expect(screen.getByText('15 Jan 2026')).toBeInTheDocument(); // member since
  });

  it('shows "Not verified" and Google sign-in when that applies', () => {
    renderApp('/account/profile', {
      preloadedState: loggedInAs({
        ...unverifiedCustomer,
        authProvider: 'google',
        createdAt: undefined,
      }),
    });
    expect(screen.getByText('Not verified')).toBeInTheDocument();
    expect(screen.getByText('Google')).toBeInTheDocument();
    expect(screen.queryByText('Member since')).not.toBeInTheDocument();
  });

  it('asks before logging out; "Back" keeps the session', async () => {
    const { user, store } = renderApp('/account/profile', { preloadedState: loggedInAs(customer) });
    await user.click(screen.getByRole('button', { name: 'Log out' }));
    expect(screen.getByRole('dialog', { name: 'Log out?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(store.getState().auth.user).toEqual(customer);
  });

  it('logs out after confirming and goes home', async () => {
    const { user, store } = renderApp('/account/profile', { preloadedState: loggedInAs(customer) });
    await user.click(screen.getByRole('button', { name: 'Log out' }));
    const dialog = screen.getByRole('dialog', { name: 'Log out?' });
    await user.click(within(dialog).getByRole('button', { name: 'Log out' }));
    await waitFor(() => expect(currentPath()).toBe('/'));
    expect(store.getState().auth.token).toBeNull();
  });
});

describe('NotFoundPage', () => {
  it('shows 404 for an unknown URL with a link home', () => {
    renderApp('/this/does/not/exist');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/');
  });
});

// Branch 17 replaced the placeholder with the real dashboard (tests/pages/admin/*.test.jsx)
describe('Admin dashboard (replaces the branch 11 placeholder)', () => {
  it('greets the admin', async () => {
    renderApp('/admin', { preloadedState: loggedInAs(admin) });
    expect(await screen.findByText(`Hello, ${admin.name}`)).toBeInTheDocument();
    expect(await screen.findByText('Revenue (delivered)')).toBeInTheDocument();
  });
});
