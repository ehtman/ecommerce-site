/**
 * Page tests for the real /account/profile (branch 12): edit profile + change password.
 * (The account summary and log out keep their branch-11 tests in OtherPages.test.jsx.)
 */
import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';
import { CUSTOMER_TOKEN, GOOD_PASSWORD, customer, loggedInAs } from '../msw/fixtures';
import { NEW_CUSTOMER_TOKEN, NEW_PASSWORD } from '../msw/fixtures/account';

const openProfile = (user = customer) =>
  renderApp('/account/profile', { preloadedState: loggedInAs(user) });

// Records the JSON body of every request with the given method + path
function recordRequests(method, path) {
  const calls = [];
  server.events.on('request:start', async ({ request }) => {
    if (request.method === method && request.url.endsWith(path)) {
      calls.push({
        body: await request.clone().json(),
        auth: request.headers.get('authorization'),
      });
    }
  });
  return calls;
}

afterEach(() => server.events.removeAllListeners());

describe('ProfilePage – profile details', () => {
  it('prefills name and phone; "Save changes" is disabled until something changes', async () => {
    const { user } = openProfile({ ...customer, phone: '03001234567' });
    expect(screen.getByRole('heading', { name: 'Profile details' })).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toHaveValue(customer.name);
    expect(screen.getByLabelText('Phone (optional)')).toHaveValue('03001234567');
    const save = screen.getByRole('button', { name: 'Save changes' });
    expect(save).toBeDisabled();
    await user.type(screen.getByLabelText('Full name'), 'a');
    expect(save).toBeEnabled();
  });

  it('shows validation errors and sends no request', async () => {
    const calls = recordRequests('PUT', '/users/profile');
    const { user } = openProfile();
    await user.clear(screen.getByLabelText('Full name'));
    await user.type(screen.getByLabelText('Full name'), 'A');
    await user.type(screen.getByLabelText('Phone (optional)'), '12345');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Name must be 2–50 characters')).toBeInTheDocument();
    expect(screen.getByText('Phone must be 03XXXXXXXXX')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('saves: toast, store updated (Navbar shows the new name), button disabled again', async () => {
    const calls = recordRequests('PUT', '/users/profile');
    const { user, store } = openProfile();
    await user.clear(screen.getByLabelText('Full name'));
    await user.type(screen.getByLabelText('Full name'), 'Ali Raza');
    await user.type(screen.getByLabelText('Phone (optional)'), '03211234567');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Profile updated')).toBeInTheDocument();
    expect(calls[0].body).toEqual({ name: 'Ali Raza', phone: '03211234567' });
    expect(store.getState().auth.user).toMatchObject({ name: 'Ali Raza', phone: '03211234567' });
    // The Navbar reads the same Redux state, so it shows the new name without a reload
    expect(screen.getByRole('button', { name: /Ali Raza/ })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled(),
    );
  });

  it('clearing the phone sends "" (the server removes it)', async () => {
    const calls = recordRequests('PUT', '/users/profile');
    const { user, store } = openProfile({ ...customer, phone: '03001234567' });
    await user.clear(screen.getByLabelText('Phone (optional)'));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Profile updated')).toBeInTheDocument();
    expect(calls[0].body.phone).toBe('');
    expect(store.getState().auth.user.phone).toBeUndefined();
  });

  it('shows a server field error under the input and the message as a toast', async () => {
    server.use(
      http.put(url('/users/profile'), () =>
        fail(400, 'Validation failed', [{ field: 'phone', message: 'Phone must be 03XXXXXXXXX' }]),
      ),
    );
    const { user, store } = openProfile();
    await user.type(screen.getByLabelText('Phone (optional)'), '03001234567');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() =>
      expect(screen.getByLabelText('Phone (optional)')).toHaveAccessibleDescription(
        'Phone must be 03XXXXXXXXX',
      ),
    );
    expect(await screen.findByText('Validation failed')).toBeInTheDocument();
    expect(store.getState().auth.user).toEqual(customer); // nothing changed (pessimistic)
  });

  it('shows a network error as a toast', async () => {
    server.use(http.put(url('/users/profile'), () => Response.error()));
    const { user } = openProfile();
    await user.type(screen.getByLabelText('Full name'), 'x');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Network error')).toBeInTheDocument();
  });
});

describe('ProfilePage – change password', () => {
  async function fillPassword(
    user,
    { current = GOOD_PASSWORD, next = NEW_PASSWORD, confirm = next } = {},
  ) {
    if (current) await user.type(screen.getByLabelText('Current password'), current);
    if (next) await user.type(screen.getByLabelText('New password'), next);
    if (confirm) await user.type(screen.getByLabelText('Confirm new password'), confirm);
    await user.click(screen.getByRole('button', { name: 'Update password' }));
  }

  it('renders the form with the password hint', () => {
    openProfile();
    expect(screen.getByRole('heading', { name: 'Change password' })).toBeInTheDocument();
    expect(screen.getByLabelText('New password')).toHaveAccessibleDescription(
      '8–64 characters with a letter and a number',
    );
  });

  it('shows validation errors and sends no request', async () => {
    const calls = recordRequests('PUT', '/users/password');
    const { user } = openProfile();
    await fillPassword(user, { current: '', next: 'short', confirm: 'different' });
    expect(await screen.findByText('Current password is required')).toBeInTheDocument();
    expect(screen.getByText('Password must be 8–64 characters')).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('stores the FRESH token, clears the form, and later requests use the new token', async () => {
    const passwordCalls = recordRequests('PUT', '/users/password');
    const profileCalls = recordRequests('PUT', '/users/profile');
    const { user, store } = openProfile();
    await fillPassword(user);

    expect(await screen.findByText('Password updated')).toBeInTheDocument();
    // Only the two passwords are sent (no confirmPassword), with the OLD token
    expect(passwordCalls[0]).toEqual({
      body: { currentPassword: GOOD_PASSWORD, newPassword: NEW_PASSWORD },
      auth: `Bearer ${CUSTOMER_TOKEN}`,
    });
    // The new token replaced the old one in Redux AND in localStorage (survives a reload)
    expect(store.getState().auth.token).toBe(NEW_CUSTOMER_TOKEN);
    expect(localStorage.getItem('token')).toBe(NEW_CUSTOMER_TOKEN);
    expect(store.getState().auth.user).toEqual(customer); // still logged in
    expect(screen.getByLabelText('Current password')).toHaveValue('');
    expect(screen.getByLabelText('New password')).toHaveValue('');

    // The next request carries the NEW token
    await user.type(screen.getByLabelText('Full name'), 'x');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(profileCalls).toHaveLength(1));
    expect(profileCalls[0].auth).toBe(`Bearer ${NEW_CUSTOMER_TOKEN}`);
  });

  it('a wrong current password (401) shows the message but does NOT log out', async () => {
    const { user, store } = openProfile();
    await fillPassword(user, { current: 'Wrong1234' });

    await waitFor(() =>
      expect(screen.getByLabelText('Current password')).toHaveAccessibleDescription(
        'Current password is incorrect',
      ),
    );
    expect(store.getState().auth.token).toBe(CUSTOMER_TOKEN);
    expect(store.getState().auth.user).toEqual(customer);
    expect(currentPath()).toBe('/account/profile');
    expect(screen.queryByText(/session has ended/i)).not.toBeInTheDocument();
  });

  it('"New password must be different" (400) appears under the new password', async () => {
    const { user } = openProfile();
    await fillPassword(user, { next: GOOD_PASSWORD });
    await waitFor(() =>
      expect(screen.getByLabelText('New password')).toHaveAccessibleDescription(
        'New password must be different',
      ),
    );
  });

  it('rate limiting (429) is shown as a toast', async () => {
    server.use(http.put(url('/users/password'), () => fail(429, 'Too many requests')));
    const { user } = openProfile();
    await fillPassword(user);
    expect(await screen.findByText('Too many requests')).toBeInTheDocument();
  });

  it('Google accounts see a note instead of the form', () => {
    openProfile({ ...customer, authProvider: 'google' });
    expect(screen.getByRole('heading', { name: 'Password' })).toBeInTheDocument();
    expect(screen.getByText(/no password to change here/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Current password')).not.toBeInTheDocument();
  });
});
