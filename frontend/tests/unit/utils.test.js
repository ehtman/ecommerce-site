/**
 * Unit tests for the small helpers in src/utils: format, redirect and storage.
 */
import { applyServerErrors, formatDate } from '../../src/utils/format';
import { safeRedirect } from '../../src/utils/redirect';
import { clearToken, loadToken, saveToken } from '../../src/utils/storage';
import { TOKEN_STORAGE_KEY } from '../../src/utils/constants';

describe('formatDate', () => {
  it('formats a date as day month year', () => {
    expect(formatDate('2026-01-15T10:00:00.000Z')).toBe('15 Jan 2026');
  });

  it('can include the time', () => {
    // The hour depends on the machine's time zone, so only check the shape
    expect(formatDate('2026-01-15T10:00:00.000Z', true)).toMatch(/^15 Jan 2026, \d{2}:\d{2}$/);
  });

  it('returns an empty string for missing dates', () => {
    expect(formatDate(undefined)).toBe('');
    expect(formatDate(null)).toBe('');
  });
});

describe('applyServerErrors', () => {
  it('calls setError for every field error from the server', () => {
    const setError = vi.fn(); // vi.fn() = a fake function that records how it was called
    applyServerErrors(
      {
        errors: [
          { field: 'email', message: 'Email already registered' },
          { message: 'no field → ignored' },
        ],
      },
      setError,
    );
    expect(setError).toHaveBeenCalledTimes(1);
    expect(setError).toHaveBeenCalledWith('email', {
      type: 'server',
      message: 'Email already registered',
    });
  });

  it('does nothing when there are no field errors', () => {
    const setError = vi.fn();
    applyServerErrors({ message: 'Network error' }, setError);
    applyServerErrors(undefined, setError);
    expect(setError).not.toHaveBeenCalled();
  });
});

describe('safeRedirect (open-redirect protection)', () => {
  it.each([
    ['/account/profile', '/account/profile'],
    ['/?a=1', '/?a=1'],
    ['https://evil.example', '/'],
    ['//evil.example', '/'],
    ['javascript:alert(1)', '/'],
    [null, '/'],
    [undefined, '/'],
  ])('%j → %j', (target, expected) => {
    expect(safeRedirect(target)).toBe(expected);
  });

  it('uses a custom fallback', () => {
    expect(safeRedirect('https://x.example', '/admin')).toBe('/admin');
  });
});

describe('token storage', () => {
  it('saves, loads and clears the token', () => {
    expect(loadToken()).toBeNull();
    saveToken('abc');
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('abc');
    expect(loadToken()).toBe('abc');
    clearToken();
    expect(loadToken()).toBeNull();
  });

  it('keeps working when the browser blocks storage', () => {
    // Make every localStorage method throw, like some private-browsing modes do
    const boom = () => {
      throw new Error('SecurityError');
    };
    const spies = ['getItem', 'setItem', 'removeItem'].map((method) =>
      vi.spyOn(Storage.prototype, method).mockImplementation(boom),
    );
    expect(loadToken()).toBeNull();
    expect(() => saveToken('abc')).not.toThrow();
    expect(() => clearToken()).not.toThrow();
    spies.forEach((spy) => spy.mockRestore()); // put the real methods back
  });
});
