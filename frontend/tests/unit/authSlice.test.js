/**
 * Unit tests for the auth slice (src/store/slices/authSlice.js) and the store wiring.
 *
 * Reducers are pure functions, so we call them directly: reducer(state, action) → new state.
 * Thunks talk to the API, so they run against the MSW mock server through a real store.
 */
import { http } from 'msw';
import authReducer, {
  fetchMe,
  initialAuthState,
  login,
  logout,
  logoutUser,
  register,
  selectAuthStatus,
  selectCurrentUser,
  setToken,
  setUser,
} from '../../src/store/slices/authSlice';
import uiReducer, { selectMobileMenuOpen, setMobileMenu } from '../../src/store/slices/uiSlice';
import { setupStore } from '../../src/store';
import { setupInterceptors } from '../../src/api/axios';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';
import { CUSTOMER_TOKEN, GOOD_PASSWORD, customer, loggedInAs } from '../msw/fixtures';

// A store with the interceptors attached, like the real app (token goes into the header)
const makeStore = (preloadedState) => {
  const store = setupStore(preloadedState);
  const eject = setupInterceptors(store, () => store.dispatch(logout()));
  onTestFinished(eject);
  return store;
};

describe('authSlice – initial state', () => {
  it('starts logged out when no token is saved', () => {
    expect(initialAuthState()).toEqual({ user: null, token: null, status: 'idle' });
  });

  it("starts in 'checking' when a token is saved (App will call /auth/me)", () => {
    localStorage.setItem('token', 'saved');
    expect(initialAuthState()).toEqual({ user: null, token: 'saved', status: 'checking' });
    // A store created now picks it up too (lazy initial state)
    expect(setupStore().getState().auth.token).toBe('saved');
  });
});

describe('authSlice – reducers', () => {
  const loggedIn = { user: customer, token: 't', status: 'idle' };

  it('logout clears user and token', () => {
    expect(authReducer(loggedIn, logout())).toEqual({ user: null, token: null, status: 'idle' });
  });

  it('setUser and setToken replace one field', () => {
    const renamed = { ...customer, name: 'New' };
    expect(authReducer(loggedIn, setUser(renamed)).user).toEqual(renamed);
    expect(authReducer(loggedIn, setToken('fresh')).token).toBe('fresh');
  });

  it("login.pending sets status 'loading' and rejected resets it", () => {
    const pending = authReducer(undefined, { type: login.pending.type });
    expect(pending.status).toBe('loading');
    expect(authReducer(pending, { type: login.rejected.type }).status).toBe('idle');
  });

  it('selectors read the auth state', () => {
    const state = { auth: loggedIn };
    expect(selectCurrentUser(state)).toBe(customer);
    expect(selectAuthStatus(state)).toBe('idle');
  });
});

describe('authSlice – thunks (with the mock API)', () => {
  it('login stores token + user and persists the token', async () => {
    const store = makeStore();
    const payload = await store
      .dispatch(login({ email: customer.email, password: GOOD_PASSWORD }))
      .unwrap();
    expect(payload.user.email).toBe(customer.email);
    expect(store.getState().auth).toEqual({
      user: customer,
      token: CUSTOMER_TOKEN,
      status: 'idle',
    });
    expect(localStorage.getItem('token')).toBe(CUSTOMER_TOKEN); // store/index.js persisted it
  });

  it('login rejects with our simple error object', async () => {
    const store = makeStore();
    await expect(
      store.dispatch(login({ email: customer.email, password: 'wrong' })).unwrap(),
    ).rejects.toEqual({ status: 401, message: 'Invalid email or password', errors: [] });
    expect(store.getState().auth.user).toBeNull();
  });

  it('register logs the new (unverified) user in', async () => {
    const store = makeStore();
    await store
      .dispatch(register({ name: 'Sara', email: 'sara@example.com', password: GOOD_PASSWORD }))
      .unwrap();
    expect(store.getState().auth.user).toMatchObject({
      name: 'Sara',
      email: 'sara@example.com',
      isEmailVerified: false,
    });
  });

  it('fetchMe loads the user for a saved token', async () => {
    localStorage.setItem('token', CUSTOMER_TOKEN);
    const store = makeStore();
    expect(store.getState().auth.status).toBe('checking');
    await store.dispatch(fetchMe());
    expect(store.getState().auth).toEqual({
      user: customer,
      token: CUSTOMER_TOKEN,
      status: 'idle',
    });
  });

  it('fetchMe with a bad token logs out and forgets the token', async () => {
    localStorage.setItem('token', 'expired');
    const store = makeStore();
    await store.dispatch(fetchMe());
    expect(store.getState().auth).toEqual({ user: null, token: null, status: 'idle' });
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('logoutUser clears the session even when the API call fails', async () => {
    server.use(http.post(url('/auth/logout'), () => fail(500, 'Server down')));
    const store = makeStore(loggedInAs(customer));
    await store.dispatch(logoutUser());
    expect(store.getState().auth.token).toBeNull();
  });
});

describe('uiSlice', () => {
  it('opens and closes the mobile menu', () => {
    const open = uiReducer(undefined, setMobileMenu(true));
    expect(selectMobileMenuOpen({ ui: open })).toBe(true);
    expect(uiReducer(open, setMobileMenu(false)).mobileMenuOpen).toBe(false);
  });
});
