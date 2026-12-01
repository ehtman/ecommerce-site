/**
 * tests/helpers/renderWithProviders.jsx – render a component like the real app does.
 *
 * WHAT: Wraps the component in the same providers as main.jsx (Redux store + router +
 *       Toaster), with a FRESH store per test and the REAL axios interceptors attached.
 * WHY:  Components use useSelector/useNavigate/<Link>; without the providers they crash.
 *       MemoryRouter = a router that keeps the URL in memory (no real browser address bar),
 *       so each test can start at any URL with `route: '/login?redirect=/x'`.
 * RETURNS: { store, user, ...everything RTL's render returns }
 *       `user` = a userEvent instance: it types and clicks like a real person (focus, key
 *       presses, pointer events), which is closer to reality than fireEvent.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import { onTestFinished } from 'vitest';
import { setupStore } from '../../src/store';
import { setupInterceptors } from '../../src/api/axios';
import { createSessionExpiredHandler } from '../../src/api/sessionExpired';
import App from '../../src/App';

// Shows the current URL in the page, so tests can assert redirects: expect(currentPath())…
function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname + location.search}</div>;
}

export const currentPath = () => screen.getByTestId('location').textContent;

// `toaster: false` when the rendered UI already contains one (App.jsx does), so toasts aren't doubled
export function renderWithProviders(
  ui,
  { route = '/', preloadedState, store, toaster = true } = {},
) {
  const testStore = store || setupStore(preloadedState);
  // Same wiring as main.jsx; removed again when the test ends (no duplicate interceptors)
  const eject = setupInterceptors(testStore, createSessionExpiredHandler(testStore));
  onTestFinished(eject);

  const result = render(
    <Provider store={testStore}>
      <MemoryRouter initialEntries={[route]}>
        {ui}
        <LocationDisplay />
        {toaster && <Toaster />}
      </MemoryRouter>
    </Provider>,
  );
  return { store: testStore, user: userEvent.setup(), ...result };
}

// Renders the WHOLE app (all routes, guards and layouts) starting at `route`
export const renderApp = (route = '/', options = {}) =>
  renderWithProviders(<App />, { ...options, route, toaster: false });
