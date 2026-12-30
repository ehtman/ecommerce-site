/**
 * Page tests for the wishlist (/account/wishlist, branch 14): list, remove, move to cart.
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';
import { resetCartMock, seedCart, seedWishlist } from '../msw/handlers/cart';
import { customer, loggedInAs } from '../msw/fixtures';
import { headphones, phone, soldOut } from '../msw/fixtures/cart';

const asCustomer = { preloadedState: loggedInAs(customer) };
const saved = () =>
  within(screen.getByRole('list', { name: 'Saved products' })).getAllByRole('listitem');

beforeEach(() => resetCartMock());

describe('WishlistPage', () => {
  it('sends a guest to login', () => {
    renderApp('/account/wishlist');
    expect(currentPath()).toBe('/login?redirect=%2Faccount%2Fwishlist');
  });

  it('shows the empty state and the account tab', async () => {
    renderApp('/account/wishlist', asCustomer);
    expect(
      await screen.findByRole('heading', { name: 'Your wishlist is empty' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse products' })).toHaveAttribute('href', '/shop');
    // The account tab (the Navbar icon has the same name, so look inside the Account nav)
    const tabs = screen.getByRole('navigation', { name: 'Account' });
    expect(within(tabs).getByRole('link', { name: 'Wishlist' })).toHaveAttribute(
      'href',
      '/account/wishlist',
    );
  });

  it("lists saved products with today's prices; sold-out ones cannot be moved", async () => {
    seedWishlist([phone, soldOut]);
    renderApp('/account/wishlist', asCustomer);
    expect(await screen.findByRole('heading', { name: 'Wishlist (2)' })).toBeInTheDocument();
    expect(saved()).toHaveLength(2);
    expect(screen.getByText('Rs 2,000')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Smart Watch is out of stock' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Wishlist (2)' })).toBeInTheDocument(); // Navbar badge
  });

  it('moves a product to the cart: added to the cart, removed from the list, badges updated', async () => {
    seedWishlist([phone, headphones]);
    const { user, store } = renderApp('/account/wishlist', asCustomer);
    await user.click(await screen.findByRole('button', { name: 'Move Galaxy Phone to cart' }));
    expect(await screen.findByText('Moved to cart')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Continue shopping' }));
    expect(saved()).toHaveLength(1);
    expect(store.getState().cart.items[0].product._id).toBe(phone._id);
    expect(screen.getByRole('link', { name: 'Cart (1)' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Wishlist (1)' })).toBeInTheDocument();
  });

  it('keeps the product saved when the cart refuses it', async () => {
    seedWishlist([phone]);
    seedCart([{ product: phone, quantity: 10 }]);
    const { user } = renderApp('/account/wishlist', asCustomer);
    await user.click(await screen.findByRole('button', { name: 'Move Galaxy Phone to cart' }));
    expect(await screen.findByText('You can buy at most 10 of one product')).toBeInTheDocument();
    expect(saved()).toHaveLength(1);
  });

  it('removes a product', async () => {
    seedWishlist([phone, headphones]);
    const { user } = renderApp('/account/wishlist', asCustomer);
    await user.click(
      await screen.findByRole('button', { name: 'Remove Wireless Headphones from wishlist' }),
    );
    expect(await screen.findByText('Removed from wishlist')).toBeInTheDocument();
    await waitFor(() => expect(saved()).toHaveLength(1));
  });

  it('shows the server error when removing fails', async () => {
    seedWishlist([phone]);
    server.use(http.delete(url('/wishlist/:id'), () => fail(500, 'Server down')));
    const { user } = renderApp('/account/wishlist', asCustomer);
    await user.click(
      await screen.findByRole('button', { name: 'Remove Galaxy Phone from wishlist' }),
    );
    expect(await screen.findByText('Server down')).toBeInTheDocument();
    expect(saved()).toHaveLength(1);
  });
});
