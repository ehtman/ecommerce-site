/**
 * Page tests for the cart (/cart, branch 14), rendered inside the whole app (guards,
 * Navbar, App's "load the cart after login" effect) against the stateful mock API.
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, ok, url } from '../msw/handlers';
import { resetCartMock, seedCart } from '../msw/handlers/cart';
import { customer, loggedInAs } from '../msw/fixtures';
import { cartView, fullCart, headphones, phone, soldOut } from '../msw/fixtures/cart';

const asCustomer = { preloadedState: loggedInAs(customer) };
const items = () => screen.getAllByTestId('cart-item');
const itemFor = (name) => items().find((li) => within(li).queryByText(name));

beforeEach(() => resetCartMock());

describe('CartPage – showing the cart', () => {
  it('shows the empty cart to a guest without requiring login', async () => {
    renderApp('/cart');
    expect(await screen.findByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument();
    expect(currentPath()).toBe('/cart');
  });

  it('shows the empty state with a link to the shop', async () => {
    renderApp('/cart', asCustomer);
    expect(await screen.findByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Continue shopping' })).toHaveAttribute(
      'href',
      '/shop',
    );
  });

  it('lists the lines with the server totals and free shipping', async () => {
    seedCart([
      { product: phone, quantity: 2 },
      { product: headphones, quantity: 1 },
    ]);
    renderApp('/cart', asCustomer);
    expect(await screen.findByRole('heading', { name: 'Shopping cart' })).toBeInTheDocument();
    expect(items()).toHaveLength(2);
    expect(within(itemFor('Galaxy Phone')).getByText('Rs 4,000')).toBeInTheDocument();
    expect(within(itemFor('Galaxy Phone')).getByText('Rs 2,000 each')).toBeInTheDocument();
    expect(screen.getByText('Subtotal (3 items)')).toBeInTheDocument();
    expect(screen.getByTestId('cart-subtotal')).toHaveTextContent('Rs 5,500');
    expect(screen.getByTestId('cart-shipping')).toHaveTextContent('Free');
    expect(screen.getByTestId('cart-total')).toHaveTextContent('Rs 5,500');
    expect(screen.getByText('You get free shipping!')).toBeInTheDocument();
  });

  it('shows shipping and the free-shipping hint below Rs 5,000 (1 item)', async () => {
    seedCart([{ product: phone, quantity: 1 }]);
    renderApp('/cart', asCustomer);
    expect(await screen.findByText('Subtotal (1 item)')).toBeInTheDocument();
    expect(screen.getByTestId('cart-shipping')).toHaveTextContent('Rs 250');
    expect(screen.getByTestId('cart-total')).toHaveTextContent('Rs 2,250');
    expect(screen.getByText('Add Rs 3,000 more for free shipping')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40');
  });

  it('shows the SERVER numbers as they are – it never recalculates them', async () => {
    // Deliberately "odd" numbers (e.g. a server-side promotion): the page must not "fix" them
    server.use(
      http.get(url('/cart'), () =>
        ok('Cart fetched', { ...fullCart, subtotal: 5000, shipping: 99, total: 1234 }),
      ),
    );
    renderApp('/cart', asCustomer);
    expect(await screen.findByTestId('cart-total')).toHaveTextContent('Rs 1,234');
    expect(screen.getByTestId('cart-subtotal')).toHaveTextContent('Rs 5,000');
    expect(screen.getByTestId('cart-shipping')).toHaveTextContent('Rs 99');
  });

  it('shows an error with "Try again" when the cart cannot be loaded', async () => {
    server.use(http.get(url('/cart'), () => fail(500, 'Server down')));
    const { user } = renderApp('/cart', asCustomer);
    expect(await screen.findByText('Could not load your cart')).toBeInTheDocument();
    expect(screen.getByText('Server down')).toBeInTheDocument();

    server.resetHandlers(); // the server is back
    seedCart([{ product: phone, quantity: 1 }]);
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Shopping cart' })).toBeInTheDocument();
  });
});

describe('CartPage – changing quantities', () => {
  it('"+" and "−" send the new quantity; totals and the badge follow the server', async () => {
    seedCart([{ product: phone, quantity: 2 }]);
    const { user } = renderApp('/cart', asCustomer);
    await screen.findByRole('heading', { name: 'Shopping cart' });
    expect(screen.getByRole('link', { name: 'Cart (2)' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Increase quantity' }));
    await waitFor(() => expect(screen.getByTestId('cart-total')).toHaveTextContent('Rs 6,000'));
    expect(screen.getByRole('link', { name: 'Cart (3)' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Decrease quantity' }));
    await waitFor(() => expect(screen.getByTestId('cart-total')).toHaveTextContent('Rs 4,250'));
    expect(screen.getByRole('link', { name: 'Cart (2)' })).toBeInTheDocument();
  });

  it('stops at 10 per product and says why', async () => {
    seedCart([{ product: phone, quantity: 10 }]);
    renderApp('/cart', asCustomer);
    expect(await screen.findByText('Limit: 10 per product')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeEnabled();
  });

  it('stops at the stock and says how many are left', async () => {
    seedCart([{ product: headphones, quantity: 3 }]); // stock is 3
    renderApp('/cart', asCustomer);
    expect(await screen.findByText('Only 3 in stock')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
  });

  it('shows the server error when an update is refused (stock changed meanwhile)', async () => {
    seedCart([{ product: phone, quantity: 1 }]);
    server.use(
      http.put(url('/cart/items/:id'), () => fail(400, 'Only 1 of Galaxy Phone left in stock')),
    );
    const { user, store } = renderApp('/cart', asCustomer);
    await screen.findByRole('heading', { name: 'Shopping cart' });
    await user.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(await screen.findByText('Only 1 of Galaxy Phone left in stock')).toBeInTheDocument();
    expect(store.getState().cart.items[0].quantity).toBe(1); // unchanged
  });

  it('marks server-reported problems and blocks checkout until they are fixed', async () => {
    seedCart([
      { product: phone, quantity: 1 },
      { product: soldOut, quantity: 1 },
    ]);
    const { user } = renderApp('/cart', asCustomer);
    const line = await waitFor(() => itemFor('Smart Watch'));
    expect(within(line).getByRole('alert')).toHaveTextContent('Out of stock');
    // A sold-out line can only be removed
    expect(
      within(line).queryByRole('button', { name: 'Increase quantity' }),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Fix the items marked in red before checkout.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Proceed to checkout' })).toBeDisabled();

    await user.click(within(line).getByRole('button', { name: 'Remove Smart Watch' }));
    await waitFor(() => expect(items()).toHaveLength(1));
    expect(screen.getByRole('button', { name: 'Proceed to checkout' })).toBeEnabled();
  });
});

describe('CartPage – removing and checkout', () => {
  it('removes one line', async () => {
    seedCart([
      { product: phone, quantity: 1 },
      { product: headphones, quantity: 1 },
    ]);
    const { user } = renderApp('/cart', asCustomer);
    await screen.findByRole('heading', { name: 'Shopping cart' });
    await user.click(screen.getByRole('button', { name: 'Remove Galaxy Phone' }));
    await waitFor(() => expect(items()).toHaveLength(1));
    expect(screen.getByTestId('cart-total')).toHaveTextContent('Rs 1,750');
  });

  it('removing the last line shows the empty state; errors are shown', async () => {
    seedCart([{ product: phone, quantity: 1 }]);
    server.use(http.delete(url('/cart/items/:id'), () => fail(500, 'Try later'), { once: true }));
    const { user } = renderApp('/cart', asCustomer);
    await screen.findByRole('heading', { name: 'Shopping cart' });
    await user.click(screen.getByRole('button', { name: 'Remove Galaxy Phone' }));
    expect(await screen.findByText('Try later')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove Galaxy Phone' }));
    expect(await screen.findByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument();
  });

  it('clears the cart after confirming; "Back" keeps it', async () => {
    seedCart([{ product: phone, quantity: 1 }]);
    const { user } = renderApp('/cart', asCustomer);
    await screen.findByRole('heading', { name: 'Shopping cart' });
    await user.click(screen.getByRole('button', { name: 'Clear cart' }));
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(items()).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Clear cart' }));
    const dialog = screen.getByRole('dialog', { name: 'Clear cart?' });
    await user.click(within(dialog).getByRole('button', { name: 'Clear cart' }));
    expect(await screen.findByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cart' })).toBeInTheDocument(); // no badge any more
  });

  it('"Proceed to checkout" goes to /checkout (branch 15)', async () => {
    server.use(
      http.get(url('/cart'), () => ok('Cart fetched', cartView([{ product: phone, quantity: 1 }]))),
    );
    const { user } = renderApp('/cart', asCustomer);
    await user.click(await screen.findByRole('button', { name: 'Proceed to checkout' }));
    expect(currentPath()).toBe('/checkout');
  });
});
