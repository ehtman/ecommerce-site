/**
 * Google sign-in on the login page, WITH a client id configured.
 *
 * Two "module mocks" (vi.mock) replace real modules for THIS FILE ONLY:
 *  - constants: pretend VITE_GOOGLE_CLIENT_ID is set
 *  - @react-oauth/google: the real button loads Google's script from the internet and
 *    opens a popup. Tests must never depend on the internet, so we swap it for two plain
 *    buttons that call onSuccess / onError like Google would.
 * vi.mock calls are "hoisted": Vitest moves them to the top, before the imports run.
 */
import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, ok, url } from '../msw/handlers';
import { customer } from '../msw/fixtures';

vi.mock('../../src/utils/constants', async (importOriginal) => ({
  ...(await importOriginal()), // keep every other constant real
  GOOGLE_CLIENT_ID: 'test-client-id.apps.googleusercontent.com',
}));

vi.mock('@react-oauth/google', () => ({
  GoogleLogin: ({ onSuccess, onError }) => (
    <>
      <button type="button" onClick={() => onSuccess({ credential: 'google-id-token' })}>
        Continue with Google
      </button>
      <button type="button" onClick={() => onError()}>
        Fail Google
      </button>
    </>
  ),
}));

describe('LoginPage with Google configured', () => {
  it('shows the Google button under an OR divider', () => {
    renderApp('/login');
    expect(screen.getByText('OR')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeInTheDocument();
  });

  it('sends the Google credential to the API and logs the user in', async () => {
    let sentBody;
    server.use(
      http.post(url('/auth/google'), async ({ request }) => {
        sentBody = await request.json();
        return ok('Login successful', { token: 'customer-token', user: customer });
      }),
    );
    const { user, store } = renderApp('/login?redirect=%2Faccount%2Fprofile');
    await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
    await waitFor(() => expect(currentPath()).toBe('/account/profile'));
    expect(sentBody).toEqual({ credential: 'google-id-token' });
    expect(store.getState().auth.user).toEqual(customer);
  });

  it('shows the API error when the server rejects the Google token', async () => {
    server.use(
      http.post(url('/auth/google'), () => fail(401, 'Google sign-in failed: invalid token')),
    );
    const { user } = renderApp('/login');
    await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
    expect(await screen.findByText('Google sign-in failed: invalid token')).toBeInTheDocument();
  });

  it('shows a toast when Google itself reports an error', async () => {
    const { user } = renderApp('/login');
    await user.click(screen.getByRole('button', { name: 'Fail Google' }));
    expect(await screen.findByText('Google sign-in failed')).toBeInTheDocument();
  });
});
