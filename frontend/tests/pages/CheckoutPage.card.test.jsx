/**
 * Card payments at checkout (Stripe). Cards are OFF in the test env, so this file switches
 * them ON by mocking the constants module (like LoginPage.google.test.jsx does for Google).
 *
 * window.location.assign really leaves the page, which a test can't do. We replace
 * `window.location` with a stand-in whose assign() is a spy (vi.stubGlobal) and put the
 * real one back after each test (vi.unstubAllGlobals).
 */
import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { customer, loggedInAs } from '../msw/fixtures';
import {
  checkoutStoreHandlers,
  orderFail,
  orderOk,
  orderUrl,
  resetOrdersDb,
} from '../msw/handlers/orders';
import { STRIPE_URL } from '../msw/fixtures/orders';

// Keep every real constant, only switch card payments on
vi.mock('../../src/utils/constants', async (importOriginal) => ({
  ...(await importOriginal()),
  CARD_ENABLED: true,
}));

let assign;
beforeEach(() => {
  // the checkout's own /addresses + /cart mock (shares the order "database"), in front of
  // the default branch 12/14 mocks; per-test server.use() overrides still come first
  server.use(...checkoutStoreHandlers);
  resetOrdersDb();
  sessionStorage.clear();
  assign = vi.fn();
  vi.stubGlobal('location', { href: 'http://localhost:5173/checkout', assign });
});
afterEach(() => vi.unstubAllGlobals());

// Opens checkout, picks "Card" on step 2 and goes to the review step
async function reviewWithCard() {
  const result = renderApp('/checkout', { preloadedState: loggedInAs(customer) });
  const { user } = result;
  await user.click(await screen.findByRole('button', { name: 'Continue to payment' }));
  expect(screen.getByText('Pay securely with a card on Stripe.')).toBeInTheDocument();
  await user.click(screen.getByRole('radio', { name: /Card/ }));
  await user.click(screen.getByRole('button', { name: 'Review order' }));
  await screen.findByText('Card (Stripe)');
  return result;
}

describe('CheckoutPage – card payments', () => {
  it('places a CARD order, then sends the browser to the Stripe URL from the API', async () => {
    const { user, store } = await reviewWithCard();
    await user.click(screen.getByRole('button', { name: 'Place order & pay' }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith(STRIPE_URL));
    expect(store.getState().checkout.step).toBe(1); // the wizard was reset before leaving
    // While the browser leaves, the wizard is replaced by a message (no double orders)
    expect(screen.getByText('Taking you to secure payment…')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Place order & pay' })).not.toBeInTheDocument();
  });

  it('refuses a payment URL that is not https and opens the order page instead', async () => {
    server.use(
      http.post(orderUrl('/payments/checkout-session'), () =>
        orderOk('Checkout session created', { url: 'javascript:alert(1)' }),
      ),
    );
    const { user } = await reviewWithCard();
    await user.click(screen.getByRole('button', { name: 'Place order & pay' }));
    expect(
      await screen.findByText('Invalid payment link. You can pay from your order page.'),
    ).toBeInTheDocument();
    expect(assign).not.toHaveBeenCalled();
    await waitFor(() => expect(currentPath()).toMatch(/^\/account\/orders\/o/));
  });

  it('when Stripe is not reachable, the order still exists and can be paid later', async () => {
    server.use(
      http.post(orderUrl('/payments/checkout-session'), () =>
        orderFail(400, 'Card payments are not configured'),
      ),
    );
    const { user } = await reviewWithCard();
    await user.click(screen.getByRole('button', { name: 'Place order & pay' }));
    expect(
      await screen.findByText(
        'Card payments are not configured. You can pay from your order page.',
      ),
    ).toBeInTheDocument();
    // The detail page offers "Pay now" for the unpaid card order
    expect(await screen.findByRole('button', { name: 'Pay now' })).toBeInTheDocument();
  });
});
