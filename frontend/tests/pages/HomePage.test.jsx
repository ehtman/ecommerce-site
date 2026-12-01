/**
 * Page tests for the real home page (branch 13): categories, featured products, new
 * arrivals, and the empty/error states. (The hero and CTA tests from branch 11 live in
 * OtherPages.test.jsx and still pass unchanged.)
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';

// The section (<section>) that a heading belongs to
const section = async (name) => (await screen.findByRole('heading', { name })).closest('section');

describe('HomePage (catalog)', () => {
  it('shows category tiles that open the filtered shop', async () => {
    renderApp('/');
    // While the categories load, grey tiles keep their place
    expect(screen.getByRole('heading', { name: 'Shop by category' })).toBeInTheDocument();
    const men = await screen.findByRole('link', { name: 'Men' });
    expect(men).toHaveAttribute('href', '/shop?category=men');
    const tiles = men.closest('section');
    expect(within(tiles).getByRole('heading', { name: 'Shop by category' })).toBeInTheDocument();
    // Only top-level categories become tiles
    expect(within(tiles).queryByRole('link', { name: 'Shoes' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Shop now' })).toHaveAttribute('href', '/shop');
  });

  it('shows featured products and new arrivals (newest first)', async () => {
    renderApp('/');
    const featured = await section('Featured products');
    await waitFor(() => expect(within(featured).getAllByRole('article')).toHaveLength(2));
    expect(within(featured).getByRole('link', { name: 'Running Shoe' })).toBeInTheDocument();
    const newest = await section('New arrivals');
    expect(within(newest).getAllByRole('article')[0]).toHaveTextContent('Wireless Headphones');
    expect(within(newest).getByRole('link', { name: 'View all →' })).toHaveAttribute(
      'href',
      '/shop?sort=newest',
    );
  });

  it('says so when there are no featured products', async () => {
    server.use(
      http.get(url('/products'), ({ request }) =>
        new URL(request.url).searchParams.get('isFeatured')
          ? HttpResponse.json(
              { success: true, message: 'ok', data: [], meta: { page: 1, pages: 1, total: 0 } },
              { headers: { 'Access-Control-Allow-Origin': 'http://localhost:5173' } },
            )
          : undefined,
      ),
    );
    renderApp('/');
    expect(
      await screen.findByRole('heading', { name: 'No featured products yet' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to the shop' })).toHaveAttribute('href', '/shop');
  });

  it('shows an error when the products cannot be loaded, and hides failed categories', async () => {
    server.use(
      http.get(url('/products'), () => fail(500, 'down')),
      http.get(url('/categories'), () => fail(500, 'down')),
    );
    const { store } = renderApp('/');
    expect(
      await screen.findByRole('heading', { name: 'Could not load products' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'New arrivals' })).not.toBeInTheDocument();
    await waitFor(() => expect(store.getState().category.status).toBe('idle'));
    expect(screen.queryByRole('heading', { name: 'Shop by category' })).not.toBeInTheDocument();
  });
});
