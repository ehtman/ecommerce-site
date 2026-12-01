/**
 * src/api/axios.js – ONE shared Axios instance for every request to our API.
 *
 * WHAT: Axios is a library for sending HTTP requests. `axios.create()` makes a configured
 *       copy ("instance") with our base URL and timeout. Pages never call axios directly;
 *       they use the small functions in api/authApi.js, which use this instance.
 * WHY ONE INSTANCE? Every request needs the same things: the base URL, the JWT in the
 *       Authorization header, and the same error shape. Doing it once here means no page
 *       can forget it.
 * WHERE: page → api/authApi.js → THIS FILE → network → server (shopease-learning/server)
 * SEE: docs/concepts/06-talking-to-the-api-axios.md
 *
 * INTERCEPTORS are functions Axios runs on EVERY request (before it is sent) and on EVERY
 * response (before our code receives it). Think of them as middleware, like Express has.
 */
import axios from 'axios';
import { API_URL, REQUEST_TIMEOUT_MS } from '../utils/constants';

const api = axios.create({
  baseURL: API_URL, // so we can write api.post('/auth/login') instead of the full URL
  timeout: REQUEST_TIMEOUT_MS, // give up after 15 s instead of spinning forever
});

// The one request where a 401 does NOT mean "your session ended": the change-password
// form (branch 12) answers 401 when the CURRENT password typed in the form is wrong.
const ROUTES_WHERE_401_IS_NOT_A_LOGOUT = ['/users/password'];

/**
 * Turns any Axios error into ONE simple, predictable object: { status, message, errors }.
 * Pages then always do `toast.error(err.message)` and never dig into Axios internals.
 */
export function toApiError(err) {
  const status = err.response?.status; // undefined when the server never answered
  // Our API always sends { success: false, message, errors? } (see the backend's error.middleware.js)
  const serverMessage = err.response?.data?.message;
  let message = serverMessage;
  if (!message) {
    // No answer from the server: either too slow (timeout) or unreachable (offline / server down)
    message = err.code === 'ECONNABORTED' ? 'Request timed out' : 'Network error';
  }
  return { status, message, errors: err.response?.data?.errors || [] };
}

/**
 * Adds our two interceptors. Called ONCE from main.jsx (and by tests).
 *
 * WHY is the store passed in instead of imported? store → authSlice → authApi → axios.
 * If axios.js imported the store, the files would import each other in a circle
 * ("circular import"), which can leave one of them undefined at start-up. Injecting
 * the store from main.jsx avoids that.
 *
 * @param store          the Redux store (we read the current token from it)
 * @param onUnauthorized called when the server rejects our token (main.jsx logs out + toast)
 * @returns a function that removes both interceptors again (tests use it to clean up)
 */
export function setupInterceptors(store, onUnauthorized) {
  // 1) REQUEST interceptor: attach the JWT to every request, if we have one
  const requestId = api.interceptors.request.use((config) => {
    const { token } = store.getState().auth; // always the LATEST token (it can change)
    if (token) config.headers.Authorization = `Bearer ${token}`; // the format `protect` expects
    return config; // must return the config, or the request is never sent
  });

  // 2) RESPONSE interceptor: success → hand back the JSON body; error → simple error object
  const responseId = api.interceptors.response.use(
    // Success: `res.data` is our envelope { success, message, data }. Returning it means
    // callers write `res.data` (the payload) instead of `res.data.data`.
    (res) => res.data,
    (err) => {
      const apiError = toApiError(err);
      const hadToken = Boolean(store.getState().auth.token);
      const isException = ROUTES_WHERE_401_IS_NOT_A_LOGOUT.includes(err.config?.url);
      // 401 = "your token is missing, expired, or outdated (password changed)".
      // Only act if we HAD a token: a 401 from the login form (wrong password) is not a logout.
      if (apiError.status === 401 && hadToken && !isException) onUnauthorized();
      // Rejecting keeps the promise "failed", so the caller's catch block runs
      return Promise.reject(apiError);
    },
  );

  // "Eject" = remove an interceptor. Without this, every test would add another copy.
  return () => {
    api.interceptors.request.eject(requestId);
    api.interceptors.response.eject(responseId);
  };
}

export default api;
