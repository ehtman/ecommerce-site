/**
 * tests/helpers/admin.js – shortcuts for the admin panel tests (branch 17).
 *
 * renderAdmin(route)  renders the WHOLE app at `route`, logged in as the admin.
 * spyRequests(method, path)
 *     records every matching request (query string + JSON body) and then lets it continue to
 *     the normal mock handler. HOW: in MSW, a resolver that returns NOTHING passes the request
 *     on to the next matching handler. So tests can check "what did the page send?" without
 *     rewriting the fake answer, and "nothing was sent" with `expect(calls).toHaveLength(0)`.
 */
import { http } from 'msw';
import { renderApp } from './renderWithProviders';
import { server } from '../msw/server';
import { url } from '../msw/handlers';
import { admin, loggedInAs } from '../msw/fixtures';

export const renderAdmin = (route, options = {}) =>
  renderApp(route, { preloadedState: loggedInAs(admin), ...options });

export function spyRequests(method, path) {
  const calls = [];
  server.use(
    http[method](url(path), async ({ request, params }) => {
      const requestUrl = new URL(request.url);
      let body = null;
      if (method !== 'get') {
        // clone(): reading a body "uses it up"; the real handler still needs to read it
        body = await request
          .clone()
          .json()
          .catch(() => null); // no JSON body (e.g. a plain DELETE)
      }
      calls.push({ query: Object.fromEntries(requestUrl.searchParams), body, params });
      // returning nothing → MSW continues with the default handler
    }),
  );
  return calls;
}
