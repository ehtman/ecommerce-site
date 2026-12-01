/**
 * tests/setup.js – runs before EVERY test file (see `test.setupFiles` in vite.config.js).
 *
 * 1) Adds jest-dom matchers: expect(el).toBeInTheDocument(), toBeDisabled(), toHaveValue()…
 * 2) Starts the MSW mock API. `onUnhandledRequest: 'error'` makes a test FAIL if the app
 *    calls an endpoint we forgot to mock, so no request can silently slip through.
 * 3) Cleans up after each test, so tests never influence each other (test isolation).
 */
import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { toast } from 'sonner';
import { server } from './msw/server';

// findBy…/waitFor give up after 1 s by default. With ~50 test files running in parallel a
// mocked page can take a little longer to load, so allow 3 s to avoid random failures.
configure({ asyncUtilTimeout: 3000 });

// jsdom has no window.matchMedia (the toast library asks it about "reduced motion")
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  });
}

// jsdom is missing a few browser APIs that Radix (behind shadcn/ui menus, dialogs and
// sheets) calls. These do-nothing versions are enough for the tests.
if (!window.ResizeObserver) {
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
}
if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {};

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

afterEach(() => {
  cleanup(); // unmount everything rendered by the test
  server.resetHandlers(); // drop the per-test overrides added with server.use()
  toast.dismiss(); // sonner keeps toasts in memory between tests
  localStorage.clear(); // no saved token leaks into the next test
});

afterAll(() => server.close());
