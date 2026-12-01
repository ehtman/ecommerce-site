/**
 * Unit tests for the shared Axios instance and its interceptors (src/api/axios.js),
 * plus the session-expired handler (src/api/sessionExpired.js).
 *
 * We send REAL requests through the instance; MSW answers them. That way we test what the
 * interceptors really do to headers, responses and errors.
 */
import { http, HttpResponse } from 'msw';
import { toast } from 'sonner';
import api, { setupInterceptors, toApiError } from '../../src/api/axios';
import { createSessionExpiredHandler, SESSION_ENDED_MESSAGE } from '../../src/api/sessionExpired';
import { authApi, userApi } from '../../src/api/authApi';
import { setupStore } from '../../src/store';
import { server } from '../msw/server';
import { fail, ok, url } from '../msw/handlers';
import { customer, loggedInAs } from '../msw/fixtures';

// Attach the interceptors to a store; onUnauthorized is a spy so we can check if it ran
const wire = (preloadedState) => {
  const store = setupStore(preloadedState);
  const onUnauthorized = vi.fn();
  onTestFinished(setupInterceptors(store, onUnauthorized));
  return { store, onUnauthorized };
};

describe('request interceptor', () => {
  it('adds "Authorization: Bearer <token>" when logged in', async () => {
    let seen;
    server.use(
      http.get(url('/echo'), ({ request }) => {
        seen = request.headers.get('authorization');
        return ok('echo');
      }),
    );
    wire(loggedInAs(customer, 'my-token'));
    await api.get('/echo');
    expect(seen).toBe('Bearer my-token');
  });

  it('sends no Authorization header when logged out', async () => {
    let seen = 'not called';
    server.use(
      http.get(url('/echo'), ({ request }) => {
        seen = request.headers.get('authorization');
        return ok('echo');
      }),
    );
    wire();
    await api.get('/echo');
    expect(seen).toBeNull();
  });
});

describe('response interceptor', () => {
  it('unwraps the body: callers get { success, message, data }', async () => {
    wire();
    const res = await authApi.forgotPassword('ali@example.com');
    expect(res).toEqual({
      success: true,
      message: 'If an account exists for this email, a reset link has been sent',
      data: null,
    });
  });

  it('turns an error response into { status, message, errors }', async () => {
    const errors = [{ field: 'email', message: 'Email is invalid' }];
    server.use(http.post(url('/auth/register'), () => fail(400, 'Validation failed', errors)));
    wire();
    await expect(authApi.register({})).rejects.toEqual({
      status: 400,
      message: 'Validation failed',
      errors,
    });
  });

  it('reports "Network error" when the API forgets its CORS headers', async () => {
    // A perfectly good 200 response… but without Access-Control-Allow-Origin.
    // The browser (jsdom) hides it from our code: this is CORS doing its job.
    server.use(http.get(url('/auth/me'), () => HttpResponse.json({ success: true })));
    wire();
    await expect(authApi.me()).rejects.toMatchObject({
      status: undefined,
      message: 'Network error',
    });
  });

  it('reports "Network error" when the server cannot be reached', async () => {
    server.use(http.get(url('/auth/me'), () => HttpResponse.error()));
    wire();
    await expect(authApi.me()).rejects.toMatchObject({
      status: undefined,
      message: 'Network error',
    });
  });

  it('calls onUnauthorized on a 401 while logged in', async () => {
    const { onUnauthorized } = wire(loggedInAs(customer, 'expired'));
    await expect(authApi.me()).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does NOT log out on a 401 when there was no token (e.g. wrong login password)', async () => {
    const { onUnauthorized } = wire();
    await expect(authApi.login({ email: 'a@b.co', password: 'wrong' })).rejects.toMatchObject({
      status: 401,
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('does NOT log out when change-password says the CURRENT password is wrong', async () => {
    server.use(http.put(url('/users/password'), () => fail(401, 'Current password is incorrect')));
    const { onUnauthorized } = wire(loggedInAs(customer));
    await expect(
      userApi.changePassword({ currentPassword: 'x', newPassword: 'Secret123' }),
    ).rejects.toMatchObject({ status: 401, message: 'Current password is incorrect' });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('can be ejected (removed) again', async () => {
    let seen;
    server.use(
      http.get(url('/echo'), ({ request }) => {
        seen = request.headers.get('authorization');
        return ok('echo');
      }),
    );
    const store = setupStore(loggedInAs(customer, 'my-token'));
    const eject = setupInterceptors(store, vi.fn());
    eject();
    const raw = await api.get('/echo');
    expect(seen).toBeNull(); // no token added any more
    expect(raw.data.message).toBe('echo'); // and the body is no longer unwrapped
  });
});

describe('toApiError', () => {
  it('says "Request timed out" for a timeout', () => {
    expect(toApiError({ code: 'ECONNABORTED' })).toEqual({
      status: undefined,
      message: 'Request timed out',
      errors: [],
    });
  });

  it('prefers the server message', () => {
    expect(toApiError({ response: { status: 409, data: { message: 'Taken' } } })).toEqual({
      status: 409,
      message: 'Taken',
      errors: [],
    });
  });
});

describe('createSessionExpiredHandler', () => {
  it('logs out and shows one "session ended" toast', () => {
    const store = setupStore(loggedInAs(customer));
    const spy = vi.spyOn(toast, 'error');
    createSessionExpiredHandler(store)();
    expect(store.getState().auth.user).toBeNull();
    expect(spy).toHaveBeenCalledWith(SESSION_ENDED_MESSAGE, { id: 'session' });
    spy.mockRestore();
  });
});
