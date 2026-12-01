/**
 * src/api/sessionExpired.js – what to do when the server rejects our token (HTTP 401).
 *
 * WHAT: Builds the `onUnauthorized` callback that the axios response interceptor calls.
 *       It logs out (clears user + token) and shows ONE toast explaining why.
 * WHY:  A token stops working when it expires (JWT_EXPIRES_IN=1d) or when the password was
 *       changed on another device (the server's tokenVersion check). The user should land
 *       in a clean logged-out state, not in a half-broken page full of errors.
 * WHY A SEPARATE FILE? main.jsx and the tests use the SAME handler, so tests check the real thing.
 * USED BY: main.jsx and tests/helpers/renderWithProviders.jsx.
 */
import { toast } from 'sonner';
import { logout } from '../store/slices/authSlice';

export const SESSION_ENDED_MESSAGE = 'Your session has ended. Please log in again.';

export function createSessionExpiredHandler(store) {
  return () => {
    store.dispatch(logout());
    // A fixed toast `id`: five failing requests at once still show only ONE message
    toast.error(SESSION_ENDED_MESSAGE, { id: 'session' });
  };
}
