/**
 * Page tests for /register.
 */
import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';
import { GOOD_PASSWORD } from '../msw/fixtures';

async function fillRegister(user, values) {
  const { name, email, password, confirmPassword = password } = values;
  if (name) await user.type(screen.getByLabelText('Full name'), name);
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  if (confirmPassword) await user.type(screen.getByLabelText('Confirm password'), confirmPassword);
  await user.click(screen.getByRole('button', { name: 'Create account' }));
}

describe('RegisterPage', () => {
  it('renders the form with the password hint', () => {
    renderApp('/register');
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      '8–64 characters with a letter and a number',
    );
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
  });

  it('shows validation errors (policy + mismatch)', async () => {
    const { user } = renderApp('/register');
    await fillRegister(user, {
      name: 'A',
      email: 'not-an-email',
      password: 'password',
      confirmPassword: 'different',
    });
    expect(await screen.findByText('Name must be 2–50 characters')).toBeInTheDocument();
    expect(screen.getByText('Email is invalid')).toBeInTheDocument();
    expect(screen.getByText('Password must contain a letter and a number')).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
  });

  it('creates the account, logs in, and shows the verify-email banner', async () => {
    let sentBody;
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST') sentBody = await request.clone().json();
    });
    const { user, store } = renderApp('/register');
    await fillRegister(user, {
      name: 'Sara Ahmed',
      email: 'sara@example.com',
      password: GOOD_PASSWORD,
    });

    expect(
      await screen.findByText('Account created! Check your email to verify your account.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(currentPath()).toBe('/'));
    // confirmPassword is NOT sent to the server
    expect(sentBody).toEqual({
      name: 'Sara Ahmed',
      email: 'sara@example.com',
      password: GOOD_PASSWORD,
    });
    expect(store.getState().auth.user).toMatchObject({
      name: 'Sara Ahmed',
      isEmailVerified: false,
    });
    expect(screen.getByText(/please verify your email \(sara@example.com\)/i)).toBeInTheDocument();
    server.events.removeAllListeners();
  });

  it('shows "Email already registered" under the email field (409)', async () => {
    server.use(
      http.post(url('/auth/register'), () =>
        fail(409, 'Email already registered', [
          { field: 'email', message: 'Email already registered' },
        ]),
      ),
    );
    const { user } = renderApp('/register');
    await fillRegister(user, {
      name: 'Ali Khan',
      email: 'ali@example.com',
      password: GOOD_PASSWORD,
    });
    await waitFor(() =>
      expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
        'Email already registered',
      ),
    );
    expect(currentPath()).toBe('/register');
  });

  it('honours a safe ?redirect after registering', async () => {
    const { user } = renderApp('/register?redirect=%2Faccount%2Fprofile');
    await fillRegister(user, {
      name: 'Sara Ahmed',
      email: 'sara@example.com',
      password: GOOD_PASSWORD,
    });
    await waitFor(() => expect(currentPath()).toBe('/account/profile'));
  });
});
