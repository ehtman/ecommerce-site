# 09 – Frontend testing

## The testing pyramid (frontend version)

```mermaid
flowchart TB
  E2E["End-to-end (few)<br/>real browser + real API<br/>(manual / headless smoke check)"]
  I["Integration: page + route tests (many)<br/>whole app, real store/router/axios, MOCKED network"]
  U["Unit tests (many, fast)<br/>validators, utils, slices, interceptors"]
  E2E --- I --- U
```

| Level              | What                                                                | Tools here                         | Count (branch 11) |
| ------------------ | ------------------------------------------------------------------- | ---------------------------------- | ----------------- |
| Unit               | pure logic: Zod schemas, helpers, reducers, thunks, interceptors    | Vitest                             | ~55               |
| Component          | one component: renders, reacts to clicks, accessible                | Testing Library + user-event       | ~40               |
| Page / integration | a URL in the whole app: guards, forms, API calls, redirects, toasts | Testing Library + MSW              | ~55               |
| End-to-end         | real browser against the real API                                   | headless smoke check (setup guide) | manual            |

The "testing trophy" idea (Kent C. Dodds) says most value for UIs comes from the **integration** layer: test the page the way a user uses it, with only the network faked.

## The tools

| Tool                            | Role                                                                                                     |
| ------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **Vitest**                      | Test runner (`describe`, `it`, `expect`, `vi.fn`). Reuses `vite.config.js`, so JSX and imports just work |
| **jsdom**                       | A fake browser (document, window, localStorage, XHR) inside Node.js                                      |
| **@testing-library/react**      | Renders components and finds elements **like a user**                                                    |
| **@testing-library/user-event** | Types and clicks like a person (focus, key presses)                                                      |
| **@testing-library/jest-dom**   | Readable matchers: `toBeInTheDocument`, `toBeDisabled`, `toHaveAccessibleDescription`                    |
| **MSW** (Mock Service Worker)   | Intercepts HTTP requests and answers them with handlers                                                  |

## Testing Library's philosophy

> "The more your tests resemble the way your software is used, the more confidence they can give you."

So we query in this order of preference:

1. `getByRole('button', { name: 'Log in' })`: what assistive technology sees
2. `getByLabelText('Email')`: how users find form fields
3. `getByText('Invalid email or password')`
4. `getByTestId(...)`: last resort (we use it only for the skeleton and the current URL)

Never test **implementation details** (state variable names, CSS classes for logic, internal functions). A refactor that keeps the screen the same must keep the tests green. A nice side effect: if `getByRole`/`getByLabelText` can't find your element, a screen-reader user probably can't either.

## Why MSW instead of mocking Axios

```mermaid
flowchart LR
  T[Test] --> P[Page] --> TH[Thunk] --> AX[Axios + interceptors] --> X{{MSW intercepts here}} --> H[handlers.js]
```

Everything up to the network is **real** code. A bug in the interceptor (e.g. forgetting the token header) is caught. With `vi.mock('axios')`, that code would never run.

- Default "happy" handlers live in `tests/msw/handlers.js`.
- A test overrides one endpoint with `server.use(http.post(url('/auth/login'), () => fail(401, '…')))`.
- `onUnhandledRequest: 'error'` fails the test if the app calls something we didn't mock.

### CORS shows up in tests too

jsdom behaves like a browser: the app runs on `http://localhost:5173`, the API on `:5000`, so jsdom sends a **preflight** `OPTIONS` request and only accepts responses with `Access-Control-Allow-Origin`. Our mock API adds these headers like the real `cors()` middleware. One test proves that a response **without** them fails as "Network error".

## Anatomy of a page test

```js
it('logs a customer in: toast, token saved, back to the home page', async () => {
  const { user, store } = renderApp('/login'); // Arrange
  await user.type(screen.getByLabelText('Email'), customer.email); // Act
  await user.type(screen.getByLabelText('Password'), GOOD_PASSWORD);
  await user.click(screen.getByRole('button', { name: 'Log in' }));
  expect(await screen.findByText('Welcome back, Ali Khan!')).toBeInTheDocument(); // Assert
  await waitFor(() => expect(currentPath()).toBe('/'));
  expect(localStorage.getItem('token')).toBe(CUSTOMER_TOKEN);
});
```

- `findBy…` / `waitFor` **wait** for async UI (API answers, lazy pages).
- `renderApp(url)` renders the whole app with a fresh store and the real interceptors.

## What we test for every page (the checklist)

- [ ] renders (heading, fields, links)
- [ ] client validation errors, and **no request** is sent
- [ ] successful submit → toast + redirect + state/storage updated
- [ ] API error → message shown, user stays on the page
- [ ] server field errors appear under the right input
- [ ] guards: each kind of visitor ends up in the right place

## Coverage

`npm run test:coverage` measures which lines ran during tests (V8 coverage) and **fails under 85% lines**. Coverage shows what is _untested_; it can't prove the tests check the right things. Treat it as a floor, not a goal.

## Check yourself

1. Why prefer `getByRole` over `getByTestId`?
2. What would a `vi.mock('axios')` test miss that an MSW test catches?
3. Why do we need `findBy` after clicking "Log in"?
4. Why does the mock API send CORS headers?

## In this repo

- `tests/` (see [tests/README.md](../../tests/README.md)), `vite.config.js` (`test` section)
