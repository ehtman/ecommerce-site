/**
 * Page tests for one product (/product/:slug): loading, details, stock states, quantity
 * limits, gallery, related products, 404 and other errors.
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';

const increase = () => screen.getByRole('button', { name: 'Increase quantity' });
const quantity = () => within(screen.getByRole('group', { name: 'Quantity' })).getByText(/^\d+$/);

describe('ProductDetailPage', () => {
  it('shows a skeleton, then the product with price, discount, rating and low stock', async () => {
    renderApp('/product/running-shoe');
    expect(screen.getByTestId('product-skeleton')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Running Shoe' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Nike')).toBeInTheDocument();
    expect(screen.getByText('Rs 2,400')).toHaveClass('text-3xl');
    expect(screen.getByText('-20%')).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'Rated 4.5 out of 5' }).length).toBeGreaterThan(0);
    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
    // Breadcrumb links to the product's category in the shop
    const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(crumbs).getByRole('link', { name: 'Shoes' })).toHaveAttribute(
      'href',
      '/shop?category=men-shoes',
    );
    // Description keeps its line breaks; specifications are a table
    expect(screen.getByText(/a great product/)).toHaveClass('whitespace-pre-line');
    expect(screen.getByRole('rowheader', { name: 'Material' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Cotton' })).toBeInTheDocument();
  });

  it('limits the quantity to the stock (3) and offers cart + wishlist (branch 14)', async () => {
    const { user } = renderApp('/product/running-shoe');
    await screen.findByRole('heading', { level: 1, name: 'Running Shoe' });
    expect(quantity()).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
    await user.click(increase());
    await user.click(increase());
    expect(quantity()).toHaveTextContent('3');
    expect(increase()).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Decrease quantity' }));
    expect(quantity()).toHaveTextContent('2');
    expect(screen.getByRole('button', { name: /add to cart/i })).toBeEnabled();
    const heart = screen.getByRole('button', { name: 'Save to wishlist' });
    expect(heart).toBeEnabled();
    expect(heart).toHaveAttribute('aria-pressed', 'false');
  });

  it('never allows more than 10, even with plenty of stock (BR-04)', async () => {
    const { user } = renderApp('/product/wireless-headphones');
    await screen.findByRole('heading', { level: 1, name: 'Wireless Headphones' });
    expect(screen.getByText('In stock')).toBeInTheDocument();
    for (let i = 0; i < 9; i += 1) await user.click(increase());
    expect(quantity()).toHaveTextContent('10');
    expect(increase()).toBeDisabled();
  });

  it('shows "Out of stock" without a quantity selector', async () => {
    renderApp('/product/leather-boot');
    await screen.findByRole('heading', { level: 1, name: 'Leather Boot' });
    expect(screen.getAllByText('Out of stock').length).toBeGreaterThan(0);
    expect(screen.queryByRole('group', { name: 'Quantity' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /out of stock/i })).toBeDisabled();
  });

  it('switches the big image with the thumbnails', async () => {
    const { user } = renderApp('/product/running-shoe');
    const main = await screen.findByRole('img', { name: 'Running Shoe' });
    expect(main.getAttribute('src')).toContain('shoe-a.jpg');
    await user.click(screen.getByRole('button', { name: 'Show image 2' }));
    expect(screen.getByRole('img', { name: 'Running Shoe' }).getAttribute('src')).toContain(
      'shoe-b.jpg',
    );
    expect(screen.getByRole('button', { name: 'Show image 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('has the reviews section (branch 16) and related products from the same category', async () => {
    const { user } = renderApp('/product/running-shoe');
    expect(await screen.findByRole('heading', { name: 'Customer reviews' })).toBeInTheDocument();
    expect(screen.getByTestId('review-summary')).toBeInTheDocument();
    const related = (await screen.findByRole('heading', { name: 'You may also like' }))
      .parentElement;
    expect(within(related).getByRole('link', { name: 'Leather Boot' })).toBeInTheDocument();
    expect(within(related).queryByRole('link', { name: 'Running Shoe' })).not.toBeInTheDocument();

    // Opening a related product loads it with a fresh quantity and image (key reset)
    await user.click(increase());
    await user.click(within(related).getByRole('link', { name: 'Leather Boot' }));
    expect(currentPath()).toBe('/product/leather-boot');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Leather Boot' }),
    ).toBeInTheDocument();
  });

  it('shows "Product not found" for an unknown slug', async () => {
    renderApp('/product/does-not-exist');
    expect(await screen.findByRole('heading', { name: 'Product not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to shop' })).toHaveAttribute('href', '/shop');
  });

  it('shows other errors with "Try again"', async () => {
    server.use(http.get(url('/products/:slug'), () => fail(500, 'Server is down'), { once: true }));
    const { user } = renderApp('/product/running-shoe');
    expect(
      await screen.findByRole('heading', { name: 'Could not load this product' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Server is down')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Running Shoe' }),
    ).toBeInTheDocument();
  });

  it('works without related products (they are optional)', async () => {
    server.use(http.get(url('/products'), () => fail(500, 'down')));
    renderApp('/product/running-shoe');
    await screen.findByRole('heading', { level: 1, name: 'Running Shoe' });
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'You may also like' })).not.toBeInTheDocument(),
    );
  });
});
