/**
 * Page tests for the pages opened from email links:
 * /verify-email, /forgot-password and /reset-password.
 */
import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, ok, url } from '../msw/handlers';
import { GOOD_PASSWORD, admin, loggedInAs, unverifiedCustomer } from '../msw/fixtures';

describe('VerifyEmailPage', () => {
  it('explains when the link has no token (and sends nothing)', () => {
    renderApp('/verify-email');
    expect(screen.getByText('The verification link is missing its token.')).toBeInTheDocument();
  });

  it('shows a spinner, then success', async () => {
    renderApp('/verify-email?token=good-verify-token');
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    expect(await screen.findByText('Email verified successfully')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start shopping' })).toHaveAttribute('href', '/');
  });

  it('shows the server error for a bad or expired token', async () => {
    renderApp('/verify-email?token=used-token');
    expect(
      await screen.findByText('Verification link is invalid or has expired'),
    ).toBeInTheDocument();
    expect(screen.getByText(/resend email/i)).toBeInTheDocument();
  });

  it('hides the yellow banner when the logged-in customer verifies', async () => {
    const { store } = renderApp('/verify-email?token=good-verify-token', {
      preloadedState: loggedInAs(unverifiedCustomer),
    });
    expect(screen.getByText(/please verify your email/i)).toBeInTheDocument();
    await screen.findByText('Email verified successfully');
    await waitFor(() => expect(store.getState().auth.user.isEmailVerified).toBe(true));
    expect(screen.queryByText(/please verify your email/i)).not.toBeInTheDocument();
  });

  it('does not touch a DIFFERENT logged-in user', async () => {
    const otherUser = { ...admin, isEmailVerified: false };
    const { store } = renderApp('/verify-email?token=good-verify-token', {
      preloadedState: loggedInAs(otherUser),
    });
    await screen.findByText('Email verified successfully');
    expect(store.getState().auth.user.isEmailVerified).toBe(false);
  });

  it('sends the request only once (a token works only once)', async () => {
    let calls = 0;
    server.use(
      http.post(url('/auth/verify-email'), () => {
        calls += 1;
        return ok('Email verified successfully', null);
      }),
    );
    const { rerender } = renderApp('/verify-email?token=good-verify-token');
    await screen.findByText('Email verified successfully');
    rerender(<></>); // a re-render must not send it again
    expect(calls).toBe(1);
  });
});

describe('ForgotPasswordPage', () => {
  it('validates the email', async () => {
    const { user } = renderApp('/forgot-password');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
  });

  it('shows the same neutral message whether or not the email exists', async () => {
    const { user } = renderApp('/forgot-password');
    await user.type(screen.getByLabelText('Email'), 'someone@example.com');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(
      await screen.findByText('If an account exists for this email, a reset link has been sent'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to login' })).toHaveAttribute('href', '/login');
    expect(screen.queryByRole('button', { name: 'Send reset link' })).not.toBeInTheDocument();
  });

  it('shows an error toast (e.g. rate limited) and keeps the form', async () => {
    server.use(
      http.post(url('/auth/forgot-password'), () =>
        fail(429, 'Too many email requests, please try again later'),
      ),
    );
    const { user } = renderApp('/forgot-password');
    await user.type(screen.getByLabelText('Email'), 'someone@example.com');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(
      await screen.findByText('Too many email requests, please try again later'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send reset link' })).toBeInTheDocument();
  });
});

describe('ResetPasswordPage', () => {
  async function fillReset(user, password, confirm = password) {
    await user.type(screen.getByLabelText('New password'), password);
    await user.type(screen.getByLabelText('Confirm new password'), confirm);
    await user.click(screen.getByRole('button', { name: 'Reset password' }));
  }

  it('explains when the link has no token', () => {
    renderApp('/reset-password');
    expect(screen.getByText(/this reset link is invalid/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Request a new one' })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
  });

  it('validates the new password', async () => {
    const { user } = renderApp('/reset-password?token=good-reset-token');
    await fillReset(user, 'short', 'other');
    expect(await screen.findByText('Password must be 8–64 characters')).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
  });

  it('shows account completion wording for a password setup email link', async () => {
    const { user } = renderApp('/reset-password?token=good-reset-token&setup=1');
    expect(await screen.findByRole('heading', { name: 'Complete your account' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('New password'), GOOD_PASSWORD);
    await user.type(screen.getByLabelText('Confirm new password'), GOOD_PASSWORD);
    expect(screen.getByRole('button', { name: 'Complete account' })).toBeInTheDocument();
  });

  it('resets the password and goes to the login page with a toast', async () => {
    let sentBody;
    server.use(
      http.post(url('/auth/reset-password'), async ({ request }) => {
        sentBody = await request.json();
        return ok('Password reset successful. Please log in with your new password.');
      }),
    );
    const { user } = renderApp('/reset-password?token=good-reset-token');
    await fillReset(user, GOOD_PASSWORD);
    expect(
      await screen.findByText('Password reset successful. Please log in with your new password.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(currentPath()).toBe('/login'));
    expect(sentBody).toEqual({ token: 'good-reset-token', password: GOOD_PASSWORD });
  });

  it('shows the server error for an expired link', async () => {
    const { user } = renderApp('/reset-password?token=expired');
    await fillReset(user, GOOD_PASSWORD);
    expect(await screen.findByText('Reset link is invalid or has expired')).toBeInTheDocument();
    expect(currentPath()).toBe('/reset-password?token=expired');
  });
});
