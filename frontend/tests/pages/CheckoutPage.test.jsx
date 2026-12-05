/**
 * Page tests for /checkout (cash on delivery; card payments are switched OFF in tests, see
 * vite.config.js). The card flow lives in CheckoutPage.card.test.jsx.
 * The whole app is rendered at the URL, so guards, layout, store and interceptors are real;
 * only the network is mocked (MSW handlers in tests/msw/handlers/orders.js).
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { customer, loggedInAs, unverifiedCustomer } from '../msw/fixtures';
import {
  checkoutStoreHandlers,
  orderFail,
  orderOk,
  orderUrl,
  resetOrdersDb,
} from '../msw/handlers/orders';
import { addresses, newAddress, welcomePreview } from '../msw/fixtures/orders';
import { CHECKOUT_STORAGE_KEY } from '../../src/store/slices/checkoutSlice';

beforeEach(() => {
  // the checkout's own /addresses + /cart mock (shares the order "database"), in front of
  // the default branch 12/14 mocks; per-test server.use() overrides still come first
  server.use(...checkoutStoreHandlers);
  resetOrdersDb(); // fresh cart, addresses and orders for every test
  sessionStorage.clear(); // no saved wizard from the previous test
});

// Opens /checkout as a logged-in customer and waits until step 1 is on screen
async function openCheckout(user = customer) {
  const result = renderApp('/checkout', { preloadedState: loggedInAs(user) });
  await screen.findByRole('heading', { name: 'Shipping address' });
  return result;
}

// Clicks through steps 1 and 2 to the review step
async function goToReview(user) {
  await user.click(screen.getByRole('button', { name: 'Continue to payment' }));
  await user.click(screen.getByRole('button', { name: 'Review order' }));
  await screen.findByRole('heading', { name: /Items \(3\)/ });
}

// Records the JSON body of every request to one endpoint
function captureBodies(method, path) {
  const bodies = [];
  server.events.on('request:start', async ({ request }) => {
    if (request.method === method && request.url === orderUrl(path)) {
      bodies.push(await request.clone().json());
    }
  });
  return bodies;
}

afterEach(() => server.events.removeAllListeners());

describe('CheckoutPage – step 1 (address)', () => {
  it('shows the stepper and pre-selects the default address', async () => {
    await openCheckout();
    expect(screen.getByRole('heading', { level: 1, name: 'Checkout' })).toBeInTheDocument();
    const steps = within(screen.getByRole('list', { name: 'Checkout steps' })).getAllByRole(
      'listitem',
    );
    expect(steps).toHaveLength(3);
    expect(steps[0]).toHaveAttribute('aria-current', 'step');
    // addresses[1] is the default → checked, addresses[0] is not
    expect(screen.getByRole('radio', { name: 'Work: Ali Khan, Islamabad' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Home: Ali Khan, Lahore' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Continue to payment' })).toBeEnabled();
  });

  it('lets the customer pick another address', async () => {
    const { user, store } = await openCheckout();
    await user.click(screen.getByRole('radio', { name: 'Home: Ali Khan, Lahore' }));
    expect(store.getState().checkout.addressId).toBe(addresses[0]._id);
  });

  it('blocks the next step when there is no address (validation)', async () => {
    server.use(http.get(orderUrl('/addresses'), () => orderOk('Addresses fetched', [])));
    await openCheckout();
    expect(screen.getByText('Add a shipping address to continue.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue to payment' })).toBeDisabled();
  });

  it('adds a new address in a modal and selects it', async () => {
    const { user, store } = await openCheckout();
    await user.click(screen.getByRole('button', { name: 'Add new address' }));
    const dialog = screen.getByRole('dialog', { name: 'Add new address' });
    // Client validation first: an empty form sends nothing
    await user.click(within(dialog).getByRole('button', { name: 'Add address' }));
    expect(await within(dialog).findByText('Phone must be 03XXXXXXXXX')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Full name'), newAddress.fullName);
    await user.type(within(dialog).getByLabelText('Phone'), newAddress.phone);
    await user.type(within(dialog).getByLabelText('City'), newAddress.city);
    await user.type(within(dialog).getByLabelText('Address line 1'), newAddress.addressLine1);
    await user.type(within(dialog).getByLabelText('Postal code'), newAddress.postalCode);
    await user.click(within(dialog).getByRole('button', { name: 'Add address' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(store.getState().checkout.addressId).toBe(newAddress._id);
    expect(await screen.findByText('Address added')).toBeInTheDocument();
  });

  it('closes the address modal with Cancel', async () => {
    const { user } = await openCheckout();
    await user.click(screen.getByRole('button', { name: 'Add new address' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('hides "Add new address" when the 5-address limit is reached', async () => {
    const five = Array.from({ length: 5 }, (_, i) => ({ ...addresses[0], _id: `addr${i}` }));
    server.use(http.get(orderUrl('/addresses'), () => orderOk('Addresses fetched', five)));
    await openCheckout();
    expect(screen.queryByRole('button', { name: 'Add new address' })).not.toBeInTheDocument();
  });

  it('shows the page with a toast when addresses fail to load', async () => {
    server.use(http.get(orderUrl('/addresses'), () => orderFail(500, 'Something went wrong')));
    await openCheckout();
    expect(await screen.findByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue to payment' })).toBeDisabled();
  });

  it('sends a customer with an empty cart back to /cart', async () => {
    server.use(
      http.get(orderUrl('/cart'), () =>
        orderOk('Cart fetched', {
          items: [],
          itemCount: 0,
          subtotal: 0,
          shipping: 0,
          total: 0,
          hasIssues: false,
          freeShippingMin: 5000,
        }),
      ),
    );
    renderApp('/checkout', { preloadedState: loggedInAs(customer) });
    await waitFor(() => expect(currentPath()).toBe('/cart'));
    expect(await screen.findByText('Your cart is empty')).toBeInTheDocument();
  });
});

describe('CheckoutPage – step navigation', () => {
  it('moves forward and back between the steps', async () => {
    const { user } = await openCheckout();
    await user.click(screen.getByRole('button', { name: 'Continue to payment' }));
    expect(screen.getByRole('heading', { name: 'Payment method' })).toBeInTheDocument();
    // Cards are switched off in tests → COD is chosen, Card is disabled
    expect(screen.getByRole('radio', { name: /Cash on Delivery/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Card/ })).toBeDisabled();
    expect(screen.getByText('Not available right now.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: 'Shipping address' })).toBeInTheDocument();

    await goToReview(user);
    const steps = within(screen.getByRole('list', { name: 'Checkout steps' })).getAllByRole(
      'listitem',
    );
    expect(steps[2]).toHaveAttribute('aria-current', 'step');
    expect(screen.getAllByLabelText('done')).toHaveLength(2); // two finished steps show ✓
    expect(screen.getByText('Cotton Kurta × 2')).toBeInTheDocument();
    expect(screen.getByText('Cash on Delivery')).toBeInTheDocument();
    // Totals come from the server's cart: 4,500 + 200 shipping
    const summary = screen.getByRole('complementary', { name: 'Order summary' });
    expect(within(summary).getByText('Rs 4,700')).toBeInTheDocument();
  });

  it('"Change" links jump back to the address and payment steps', async () => {
    const { user } = await openCheckout();
    await goToReview(user);
    await user.click(screen.getByRole('button', { name: 'Change payment method' }));
    expect(screen.getByRole('heading', { name: 'Payment method' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Review order' }));
    await user.click(screen.getByRole('button', { name: 'Change address' }));
    expect(screen.getByRole('heading', { name: 'Shipping address' })).toBeInTheDocument();
    await goToReview(user);
    // the ghost "Back" button under "Place order" goes to step 2
    const summary = screen.getByRole('complementary', { name: 'Order summary' });
    await user.click(within(summary).getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: 'Payment method' })).toBeInTheDocument();
  });

  it('saves the wizard in sessionStorage while the customer goes along', async () => {
    const { user } = await openCheckout();
    await goToReview(user);
    await user.type(screen.getByLabelText('Order note (optional)'), 'Ring twice');
    const saved = JSON.parse(sessionStorage.getItem(CHECKOUT_STORAGE_KEY));
    expect(saved).toMatchObject({ step: 3, addressId: addresses[1]._id, note: 'Ring twice' });
  });

  it('restores the saved wizard after a refresh', async () => {
    // A "refresh" = a brand-new store that reads what the previous page saved
    sessionStorage.setItem(
      CHECKOUT_STORAGE_KEY,
      JSON.stringify({ step: 3, addressId: addresses[1]._id, note: 'Ring twice' }),
    );
    renderApp('/checkout', { preloadedState: loggedInAs(customer) });
    expect(await screen.findByLabelText('Order note (optional)')).toHaveValue('Ring twice');
  });

  it('falls back to step 1 when the remembered address no longer exists', async () => {
    sessionStorage.setItem(
      CHECKOUT_STORAGE_KEY,
      JSON.stringify({ step: 3, addressId: 'deleted-address' }),
    );
    const { store } = await openCheckout();
    // the default address gets selected instead, and the wizard goes back to step 1
    await waitFor(() => expect(store.getState().checkout.step).toBe(1));
    expect(screen.getByRole('radio', { name: 'Work: Ali Khan, Islamabad' })).toBeChecked();
  });
});

describe('CheckoutPage – coupons', () => {
  it('rejects a badly formatted code without asking the server', async () => {
    const bodies = captureBodies('POST', '/coupons/validate');
    const { user } = await openCheckout();
    await goToReview(user);
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByText('Enter a coupon code')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Coupon code'), 'a!');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByText('Coupon code must be 3–20 letters or digits')).toBeInTheDocument();
    expect(screen.getByLabelText('Coupon code')).toHaveAttribute('aria-invalid', 'true');
    expect(bodies).toHaveLength(0);
  });

  it('applies a valid coupon (Enter key), shows the discount, then removes it', async () => {
    const { user, store } = await openCheckout();
    await goToReview(user);
    // typed in lower case → sent in upper case
    await user.type(screen.getByLabelText('Coupon code'), 'welcome10{Enter}');
    expect(await screen.findByText('WELCOME10 applied')).toBeInTheDocument();
    expect(screen.getByText('Discount (WELCOME10)')).toBeInTheDocument();
    expect(screen.getByText('- Rs 450')).toBeInTheDocument();
    expect(
      screen.getByText(`Rs ${welcomePreview.totalPrice.toLocaleString('en-PK')}`),
    ).toBeInTheDocument();
    expect(store.getState().checkout.couponCode).toBe('WELCOME10');

    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(screen.queryByText('WELCOME10 applied')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Coupon code')).toHaveValue('');
    expect(store.getState().checkout.couponCode).toBe('');
  });

  it('shows the server reason for an unknown or expired coupon', async () => {
    const { user } = await openCheckout();
    await goToReview(user);
    await user.type(screen.getByLabelText('Coupon code'), 'NOPE123');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(await screen.findByText('Coupon not found')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Coupon code'));
    await user.type(screen.getByLabelText('Coupon code'), 'OLDCODE');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(await screen.findByText('Coupon expired')).toBeInTheDocument();
    expect(screen.queryByText(/Discount/)).not.toBeInTheDocument();
  });

  it('re-checks a remembered coupon after a refresh', async () => {
    sessionStorage.setItem(
      CHECKOUT_STORAGE_KEY,
      JSON.stringify({ step: 3, addressId: addresses[1]._id, couponCode: 'WELCOME10' }),
    );
    renderApp('/checkout', { preloadedState: loggedInAs(customer) });
    expect(await screen.findByText('WELCOME10 applied')).toBeInTheDocument();
  });

  it('drops a remembered coupon that is no longer valid', async () => {
    sessionStorage.setItem(
      CHECKOUT_STORAGE_KEY,
      JSON.stringify({ step: 3, addressId: addresses[1]._id, couponCode: 'OLDCODE' }),
    );
    const { store } = renderApp('/checkout', { preloadedState: loggedInAs(customer) });
    await waitFor(() => expect(store.getState().checkout.couponCode).toBe(''));
    expect(await screen.findByLabelText('Coupon code')).toHaveValue('');
  });
});

describe('CheckoutPage – placing the order', () => {
  it('places a COD order: sends choices only, clears the cart, shows the success page', async () => {
    const bodies = captureBodies('POST', '/orders');
    const { user, store } = await openCheckout();
    await goToReview(user);
    await user.type(screen.getByLabelText('Coupon code'), 'WELCOME10');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    await screen.findByText('WELCOME10 applied');
    await user.type(screen.getByLabelText('Order note (optional)'), '  Call first  ');
    await user.click(screen.getByRole('button', { name: 'Place order' }));

    expect(
      await screen.findByRole('heading', { name: 'Thank you for your order!' }),
    ).toBeInTheDocument();
    expect(currentPath()).toMatch(/^\/order-success\//);
    expect(screen.getByText('Order placed!')).toBeInTheDocument();
    // Only choices travel to the server, never prices
    expect(bodies[0]).toEqual({
      addressId: addresses[1]._id,
      paymentMethod: 'COD',
      couponCode: 'WELCOME10',
      note: 'Call first',
    });
    await waitFor(() => expect(store.getState().cart.items).toHaveLength(0));
    expect(store.getState().checkout.step).toBe(1); // wizard reset
  });

  it('sends no coupon or note when none were given', async () => {
    const bodies = captureBodies('POST', '/orders');
    const { user } = await openCheckout();
    await goToReview(user);
    await user.click(screen.getByRole('button', { name: 'Place order' }));
    await screen.findByRole('heading', { name: 'Thank you for your order!' });
    expect(bodies[0]).toEqual({ addressId: addresses[1]._id, paymentMethod: 'COD' });
  });

  it('409: lists the out-of-stock items and links to the cart', async () => {
    server.use(
      http.post(orderUrl('/orders'), () =>
        orderFail(409, 'Some items in your cart are unavailable', [
          { product: 'p2', name: 'Leather Wallet', reason: 'Only 0 left in stock', available: 0 },
          { reason: 'This product is no longer available' },
        ]),
      ),
    );
    const { user } = await openCheckout();
    await goToReview(user);
    await user.click(screen.getByRole('button', { name: 'Place order' }));
    const alert = await screen.findByText('Some items need attention:');
    const box = alert.parentElement;
    expect(within(box).getByText('Leather Wallet: Only 0 left in stock')).toBeInTheDocument();
    expect(within(box).getByText('Item: This product is no longer available')).toBeInTheDocument();
    expect(within(box).getByRole('link', { name: 'Go to cart' })).toHaveAttribute('href', '/cart');
    expect(screen.getByText('Some items in your cart are unavailable')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Place order' })).toBeEnabled(); // can retry
  });

  it('403 unverified email: shows the verify notice + banner and blocks the button', async () => {
    server.use(
      http.post(orderUrl('/orders'), () =>
        orderFail(403, 'Please verify your email address before placing an order'),
      ),
    );
    const { user, store } = await openCheckout();
    await goToReview(user);
    await user.click(screen.getByRole('button', { name: 'Place order' }));
    expect(
      await screen.findByText('Please verify your email address before placing an order'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Please verify your email before placing an order.'),
    ).toBeInTheDocument();
    // The layout's yellow banner appears too (it reads the same user flag)
    expect(screen.getByText(/to place orders\./)).toBeInTheDocument();
    expect(store.getState().auth.user.isEmailVerified).toBe(false);
    expect(screen.getByRole('button', { name: 'Place order' })).toBeDisabled();
  });

  it('an unverified customer sees the notice up front and can resend the email', async () => {
    const bodies = captureBodies('POST', '/orders');
    const { user } = await openCheckout(unverifiedCustomer);
    await goToReview(user);
    expect(screen.getByRole('button', { name: 'Place order' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Resend verification email' }));
    expect(await screen.findByText('Verification email sent')).toBeInTheDocument();
    expect(bodies).toHaveLength(0);
  });

  it('shows the resend error (e.g. 429) from the notice', async () => {
    server.use(
      http.post(orderUrl('/auth/resend-verification'), () =>
        orderFail(429, 'Too many requests, please try again later'),
      ),
    );
    const { user } = await openCheckout(unverifiedCustomer);
    await goToReview(user);
    await user.click(screen.getByRole('button', { name: 'Resend verification email' }));
    expect(
      await screen.findByText('Too many requests, please try again later'),
    ).toBeInTheDocument();
  });

  it('disables "Place order" when the cart has issues', async () => {
    server.use(
      http.get(orderUrl('/cart'), () =>
        orderOk('Cart fetched', {
          items: [
            {
              product: {
                _id: 'p1',
                name: 'Gone',
                slug: 'gone',
                price: 100,
                stock: 0,
                isActive: true,
              },
              quantity: 1,
              lineTotal: 100,
              issue: 'Out of stock',
            },
          ],
          itemCount: 1,
          subtotal: 100,
          shipping: 200,
          total: 300,
          hasIssues: true,
          freeShippingMin: 5000,
        }),
      ),
    );
    const { user } = await openCheckout();
    await user.click(screen.getByRole('button', { name: 'Continue to payment' }));
    await user.click(screen.getByRole('button', { name: 'Review order' }));
    expect(await screen.findByRole('button', { name: 'Place order' })).toBeDisabled();
  });
});

describe('CheckoutPage – guard', () => {
  it('sends a guest to the login page with a redirect back', async () => {
    renderApp('/checkout');
    await waitFor(() => expect(currentPath()).toBe('/login?redirect=%2Fcheckout'));
  });
});
