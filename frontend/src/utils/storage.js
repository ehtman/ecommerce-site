/**
 * src/utils/storage.js – read/write the login token in the browser's localStorage.
 *
 * WHAT: Three tiny functions: loadToken, saveToken, clearToken.
 * WHY:  localStorage survives a page reload, so the user stays logged in after F5.
 *       Wrapping it in try/catch matters: in some private-browsing modes or with
 *       blocked site data, simply touching localStorage THROWS an error. The app
 *       must keep working (the user just has to log in again after a reload).
 * USED BY: store/slices/authSlice.js (initial state) and store/index.js (persisting).
 * SECURITY: localStorage can be read by any script running on our page, so an XSS bug
 *           could steal the token. See docs/concepts/10-frontend-security.md for the
 *           trade-offs versus httpOnly cookies.
 */
import { TOKEN_STORAGE_KEY } from './constants';

// Returns the saved token, or null when there is none (or storage is blocked)
export function loadToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null; // storage blocked → behave as "not logged in"
  }
}

// Saves the token so the next page load can restore the session
export function saveToken(token) {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // storage blocked → the session simply won't survive a reload
  }
}

// Forgets the token (on logout or when the server rejects it)
export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // nothing to clean up if storage is blocked
  }
}
