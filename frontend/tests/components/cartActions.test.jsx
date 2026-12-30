/**
 * Branch 14 wiring outside the cart pages: Navbar badges, the cart/wishlist loading after
 * login and reset on logout (App.jsx), and the add-to-cart / heart buttons on ProductCard
 * and ProductDetailPage (including guests → login and admins → refused).
 */
import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import Navbar from '../../src/components/layout/Navbar';
import { currentPath, renderApp, renderWithProviders } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';
import { cartCatalogReads, resetCartMock, seedCart, seedWishlist } from '../msw/handlers/cart';
import { GOOD_PASSWORD, admin, customer, loggedInAs } from '../msw/fixtures';
import { headphones, phone } from '../msw/fixtures/cart';

const asCustomer = { preloadedState: loggedInAs(customer) };

beforeEach(() => {
  resetCartMock();
  // the shop/product pages must list the cart mock's products (branch 13's catalog mock has
  // other ids), so these reads win over the default catalog handlers in this file
  server.use(...cartCatalogReads);
});

describe('Navbar badges', () => {
  it('guests see plain cart/wishlist links (no numbers)', () => {
    renderWithProviders(<Navbar />);
    expect(screen.getByRole('link', { name: 'Cart' })).toHaveAttribute('href', '/cart');
    expect(screen.getByRole('link', { name: 'Wishlist' })).toHaveAttribute(
      'href',
      '/account/wishlist',
    );
    expect(screen.queryByTestId('cart-badge')).not.toBeInTheDocument();
  });

  it('shows the counts from the store, with 99+ for huge numbers', () => {
    renderWithProviders(<Navbar />, {
      preloadedState: {
        ...loggedInAs(customer),
        cart: { itemCount: 120 },
        wishlist: { productIds: ['a', 'b'] },
      },
    });
    expect(screen.getByTestId('cart-badge')).toHaveTextContent('99+');
    expect(screen.getByRole('link', { name: 'Cart (120)' })).toBeInTheDocument();
    expect(screen.getByTestId('wishlist-badge')).toHaveTextContent('2');
  });

  it('admins get no cart or wishlist icons', () => {
    renderWithProviders(<Navbar />, { preloadedState: loggedInAs(admin) });
    expect(screen.queryByRole('link', { name: /cart/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /wishlist/i })).not.toBeInTheDocument();
  });
});

describe('Loading after login, clearing on logout (App.jsx)', () => {
  it('a customer who logs in gets their cart and wishlist counts', async () => {
    seedCart([{ product: phone, quantity: 2 }]);
    seedWishlist([headphones]);
    const { user } = renderApp('/login');
    await user.type(screen.getByLabelText('Email'), customer.email);
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByLabelText('Password');
    await user.type(screen.getByLabelText('Password'), GOOD_PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('link', { name: 'Cart (2)' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Wishlist (1)' })).toBeInTheDocument();
  });

  it('logging out empties both (no old data for the next person)', async () => {
    seedCart([{ product: phone, quantity: 2 }]);
    const { user, store } = renderApp('/', asCustomer);
    await screen.findByRole('link', { name: 'Cart (2)' });
    await user.click(screen.getByRole('button', { name: customer.name }));
    await user.click(screen.getByRole('menuitem', { name: 'Logout' }));
    await waitFor(() => expect(store.getState().cart.itemCount).toBe(0));
    expect(screen.getByRole('link', { name: 'Cart' })).toBeInTheDocument();
  });

  it('nothing is loaded for an admin (the API would answer 403)', async () => {
    const { store } = renderApp('/', { preloadedState: loggedInAs(admin) });
    await screen.findByRole('link', { name: 'Open admin panel' });
    expect(store.getState().cart.status).toBe('idle');
    expect(store.getState().wishlist.status).toBe('idle');
  });
});

describe('Product grids and wishlist controls', () => {
  it.each(['/shop', '/'])('%s product cards omit Add to cart and Buy now buttons', async (path) => {
    renderApp(path);
    await screen.findAllByRole('link', { name: 'Galaxy Phone' });
    expect(screen.queryByRole('button', { name: 'Add Galaxy Phone to cart' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Buy Galaxy Phone now' })).not.toBeInTheDocument();
  });

  it('product page still allows a guest to add to cart and buy now', async () => {
    const { user } = renderApp('/product/galaxy-phone');
    await user.click(await screen.findByRole('button', { name: 'Add to cart' }));
    expect(await screen.findByText('Added to cart')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Continue shopping' }));
    await user.click(screen.getByRole('button', { name: 'Buy now' }));
    await waitFor(() => expect(currentPath()).toBe('/checkout'));
    expect(await screen.findByRole('heading', { name: 'Checkout' })).toBeInTheDocument();
  });

  it('scrolls to the top when navigating from home to a product', async () => {
    const originalScrollY = window.scrollY;
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 500 });
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { user } = renderApp('/');
    await screen.findAllByRole('link', { name: 'Galaxy Phone' });
    scrollTo.mockClear();

    await user.click(screen.getAllByRole('link', { name: 'Galaxy Phone' })[0]);
    await screen.findByRole('heading', { name: 'Galaxy Phone' });
    expect(scrollTo).toHaveBeenCalledWith(0, 0);

    scrollTo.mockRestore();
    Object.defineProperty(window, 'scrollY', { configurable: true, value: originalScrollY });
  });

  it('a guest clicking the heart is sent to login too while accounts are enabled', async () => {
    const { user } = renderApp('/shop');
    await user.click(await screen.findByRole('button', { name: 'Save Galaxy Phone to wishlist' }));
    expect(currentPath()).toBe('/login?redirect=%2Fshop');
  });

  it('an admin is told admins cannot shop', async () => {
    const { user } = renderApp('/product/galaxy-phone', { preloadedState: loggedInAs(admin) });
    await user.click(await screen.findByRole('button', { name: 'Add to cart' }));
    expect(
      await screen.findByText('Admins cannot shop. Log in with a customer account.'),
    ).toBeInTheDocument();
  });

  it('a customer adds to the cart on the product page: toast + badge from the server answer', async () => {
    const { user } = renderApp('/product/galaxy-phone', asCustomer);
    await user.click(await screen.findByRole('button', { name: 'Add to cart' }));
    expect(await screen.findByText('Added to cart')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Continue shopping' }));
    expect(screen.getByRole('link', { name: 'Cart (1)' })).toBeInTheDocument();
  });

  it('a guest can use Buy now from the product page without signing in', async () => {
    const { user } = renderApp('/product/galaxy-phone');
    await user.click(await screen.findByRole('button', { name: 'Buy now' }));
    await waitFor(() => expect(currentPath()).toBe('/checkout'));
    expect(await screen.findByRole('heading', { name: 'Checkout' })).toBeInTheDocument();
  });

  it('shows the server error when the add is refused', async () => {
    seedCart([{ product: headphones, quantity: 3 }]);
    const { user } = renderApp('/product/wireless-headphones', asCustomer);
    await user.click(await screen.findByRole('button', { name: 'Add to cart' }));
    expect(
      await screen.findByText('Only 3 of Wireless Headphones left in stock'),
    ).toBeInTheDocument();
  });

  it('the heart saves and un-saves (aria-pressed + Navbar badge)', async () => {
    const { user } = renderApp('/shop', asCustomer);
    const heart = await screen.findByRole('button', { name: 'Save Galaxy Phone to wishlist' });
    expect(heart).toHaveAttribute('aria-pressed', 'false');
    await user.click(heart);
    expect(await screen.findByText('Saved to wishlist')).toBeInTheDocument();
    expect(heart).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'Wishlist (1)' })).toBeInTheDocument();

    await user.click(heart);
    expect(await screen.findByText('Removed from wishlist')).toBeInTheDocument();
    expect(heart).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows the error when the heart fails', async () => {
    server.use(http.post(url('/wishlist/:id'), () => fail(404, 'Product not found')));
    const { user } = renderApp('/shop', asCustomer);
    await user.click(await screen.findByRole('button', { name: 'Save Galaxy Phone to wishlist' }));
    expect(await screen.findByText('Product not found')).toBeInTheDocument();
  });
});

describe('ProductDetailPage actions', () => {
  it('adds the chosen quantity to the cart', async () => {
    const { user, store } = renderApp('/product/galaxy-phone', asCustomer);
    await user.click(await screen.findByRole('button', { name: 'Increase quantity' }));
    await user.click(screen.getByRole('button', { name: 'Increase quantity' }));
    await user.click(screen.getByRole('button', { name: 'Add to cart' }));
    expect(await screen.findByText('Added to cart')).toBeInTheDocument();
    expect(store.getState().cart.items[0].quantity).toBe(3);
    await user.click(await screen.findByRole('button', { name: 'Continue shopping' }));
    expect(screen.getByRole('link', { name: 'Cart (3)' })).toBeInTheDocument();
  });

  it('the quantity stops at the stock (3 headphones)', async () => {
    const { user } = renderApp('/product/wireless-headphones', asCustomer);
    const plus = await screen.findByRole('button', { name: 'Increase quantity' });
    await user.click(plus);
    await user.click(plus);
    expect(plus).toBeDisabled();
    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
  });

  it('shows the server message when the cart already holds the maximum', async () => {
    seedCart([{ product: phone, quantity: 10 }]);
    const { user } = renderApp('/product/galaxy-phone', asCustomer);
    await user.click(await screen.findByRole('button', { name: 'Add to cart' }));
    expect(await screen.findByText('You can buy at most 10 of one product')).toBeInTheDocument();
  });

  it('a guest can add the selected quantity without signing in', async () => {
    const { user } = renderApp('/product/galaxy-phone');
    await user.click(await screen.findByRole('button', { name: 'Add to cart' }));
    expect(await screen.findByText('Added to cart')).toBeInTheDocument();
    expect(currentPath()).toBe('/product/galaxy-phone');
    expect(screen.getByText('Your cart')).toBeInTheDocument();
  });

  it('the wishlist button toggles, and errors are shown', async () => {
    const { user } = renderApp('/product/galaxy-phone', asCustomer);
    const heart = await screen.findByRole('button', { name: 'Save to wishlist' });
    await user.click(heart);
    expect(await screen.findByText('Saved to wishlist')).toBeInTheDocument();
    expect(heart).toHaveAttribute('aria-pressed', 'true');
    await user.click(heart);
    expect(await screen.findByText('Removed from wishlist')).toBeInTheDocument();

    server.use(http.post(url('/wishlist/:id'), () => fail(500, 'Server down')));
    await user.click(heart);
    expect(await screen.findByText('Server down')).toBeInTheDocument();
  });

  it('an admin cannot use the wishlist button', async () => {
    const { user } = renderApp('/product/galaxy-phone', { preloadedState: loggedInAs(admin) });
    await user.click(await screen.findByRole('button', { name: 'Save to wishlist' }));
    expect(
      await screen.findByText('Admins cannot shop. Log in with a customer account.'),
    ).toBeInTheDocument();
  });
});
