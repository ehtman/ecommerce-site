/**
 * Page tests for /login and /admin/login.
 * We render the WHOLE app at the URL (renderApp), so the guards, layout and routes are real;
 * only the network is mocked (MSW). That is as close to a real user as unit tests get.
 */
import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, ok, url } from '../msw/handlers';
import { ADMIN_TOKEN, CUSTOMER_TOKEN, GOOD_PASSWORD, admin, customer } from '../msw/fixtures';

// Fill the form the way a person would: click, type, submit
async function fillLogin(user, { email, password }) {
  if (email) await user.type(screen.getByLabelText('Email'), email);
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  if (password) await user.type(await screen.findByLabelText('Password'), password);
  if (password) {
    await user.click(screen.getByRole('button', { name: 'Log in' }));
  }
}

describe('LoginPage', () => {
  it('renders the form with links to register and forgot password', () => {
    renderApp('/login');
    expect(screen.getByRole('heading', { level: 1, name: 'Log in' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/register',
    );
    // VITE_GOOGLE_CLIENT_ID is empty in tests → no Google button
    expect(screen.queryByText('OR')).not.toBeInTheDocument();
  });

  it('shows validation errors and sends nothing when the form is empty', async () => {
    const spy = vi.fn();
    server.events.on('request:start', spy); // count every request MSW sees
    const { user } = renderApp('/login');
    await fillLogin(user, {});
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(spy).not.toHaveBeenCalled();
    server.events.removeAllListeners();
  });

  it('uses the generic email-first step before password entry', async () => {
    let sentBody;
    server.use(
      http.post(url('/auth/password-setup'), async ({ request }) => {
        sentBody = await request.json();
        return ok(
          'If this email belongs to an account that needs a password, a setup link has been sent.',
        );
      }),
    );
    const { user } = renderApp('/login');
    await user.type(screen.getByLabelText('Email'), customer.email);
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByLabelText('Password')).toBeInTheDocument();
    expect(
      screen.getByText(/If this email belongs to an account that needs a password/),
    ).toBeInTheDocument();
    expect(sentBody).toEqual({ email: customer.email });
  });

  it('logs a customer in: toast, token saved, back to the home page', async () => {
    const { user, store } = renderApp('/login');
    await fillLogin(user, { email: customer.email, password: GOOD_PASSWORD });
    expect(await screen.findByText(`Welcome back, ${customer.name}!`)).toBeInTheDocument();
    await waitFor(() => expect(currentPath()).toBe('/'));
    expect(store.getState().auth.user).toEqual(customer);
    expect(localStorage.getItem('token')).toBe(CUSTOMER_TOKEN);
    // The Navbar now shows the user instead of Login/Register
    expect(screen.getByRole('button', { name: customer.name })).toBeInTheDocument();
  });

  it('returns to the ?redirect page after logging in', async () => {
    const { user } = renderApp('/login?redirect=%2Faccount%2Fprofile');
    await fillLogin(user, { email: customer.email, password: GOOD_PASSWORD });
    await waitFor(() => expect(currentPath()).toBe('/account/profile'));
  });

  it('ignores a ?redirect to another website (open-redirect protection)', async () => {
    const { user } = renderApp('/login?redirect=https://evil.example');
    await fillLogin(user, { email: customer.email, password: GOOD_PASSWORD });
    await waitFor(() => expect(currentPath()).toBe('/'));
  });

  it('keeps the redirect on the "Create an account" link', () => {
    renderApp('/login?redirect=%2Faccount%2Fprofile');
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/register?redirect=%2Faccount%2Fprofile',
    );
  });

  it('sends an admin who logs in here to the admin panel', async () => {
    const { user, store } = renderApp('/login');
    await fillLogin(user, { email: admin.email, password: GOOD_PASSWORD });
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(currentPath()).toBe('/admin');
    expect(store.getState().auth.token).toBe(ADMIN_TOKEN);
  });

  it('shows the API error and stays on the page', async () => {
    const { user, store } = renderApp('/login');
    await fillLogin(user, { email: customer.email, password: 'wrong-password' });
    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(currentPath()).toBe('/login');
    expect(store.getState().auth).toMatchObject({ user: null, token: null, status: 'idle' });
  });

  it('shows server field errors under the matching input', async () => {
    server.use(
      http.post(url('/auth/password-setup'), () =>
        fail(400, 'Validation failed', [{ field: 'email', message: 'Email is not allowed' }]),
      ),
    );
    const { user } = renderApp('/login');
    await user.type(screen.getByLabelText('Email'), customer.email);
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('Email is not allowed')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Email is not allowed');
  });
});

describe('AdminLoginPage', () => {
  it('validates the fields', async () => {
    const { user } = renderApp('/admin/login');
    // Lazy page: findBy… waits until its code has "downloaded"
    await user.click(await screen.findByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
  });

  it('logs an admin in and opens the dashboard', async () => {
    const { user } = renderApp('/admin/login');
    await user.type(await screen.findByLabelText('Email'), admin.email);
    await user.type(screen.getByLabelText('Password'), GOOD_PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText(`Hello, ${admin.name}`)).toBeInTheDocument();
    expect(currentPath()).toBe('/admin');
  });

  it('refuses a customer (403) with the server message', async () => {
    const { user, store } = renderApp('/admin/login');
    await user.type(await screen.findByLabelText('Email'), customer.email);
    await user.type(screen.getByLabelText('Password'), GOOD_PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Admin access only')).toBeInTheDocument();
    expect(store.getState().auth.user).toBeNull();
  });

  it('has a link back to the store', async () => {
    renderApp('/admin/login');
    expect(await screen.findByRole('link', { name: '← Back to store' })).toHaveAttribute(
      'href',
      '/',
    );
  });
});
