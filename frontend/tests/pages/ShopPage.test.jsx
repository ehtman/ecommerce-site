/**
 * Page tests for the shop (/shop): loading, results, URL-driven filters, sort, search,
 * pagination, empty and error states, and the phone filter drawer.
 *
 * The MSW handler really filters and pages the 15 fixture products (12 per page), so each
 * test can check BOTH halves of "URL as state": the URL changed AND the new results loaded.
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';

// The product names currently shown (each card's name is an <h3> heading)
const shownNames = () =>
  within(document.getElementById('results'))
    .queryAllByRole('heading', { level: 3 })
    .map((h) => h.textContent);

// Waits until the product grid finished loading
const waitForResults = () =>
  waitFor(() => expect(screen.queryAllByTestId('card-skeleton')).toHaveLength(0));

// Records the query string of every GET /products request (to prove a REFETCH happened)
const recordProductRequests = () => {
  const seen = [];
  server.events.on('request:start', ({ request }) => {
    const u = new URL(request.url);
    if (request.method === 'GET' && u.pathname.endsWith('/products')) seen.push(u.search);
  });
  onTestFinished(() => server.events.removeAllListeners());
  return seen;
};

describe('ShopPage', () => {
  it('shows skeletons first, then the first page of products with a count and pagination', async () => {
    renderApp('/shop');
    expect(screen.getAllByTestId('card-skeleton')).toHaveLength(6);
    expect(screen.getByText('Loading products…')).toBeInTheDocument();
    expect(await screen.findByText('15 products')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'All products' })).toBeInTheDocument();
    expect(shownNames()).toHaveLength(12);
    expect(shownNames()[0]).toBe('Wireless Headphones'); // default sort: newest first
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
    // Categories (Redux) and brands arrived for the sidebar
    expect(await screen.findByRole('button', { name: 'Electronics' })).toBeInTheDocument();
    expect(await screen.findByRole('combobox', { name: 'Brand' })).toBeInTheDocument();
  });

  it('pagination writes ?page= to the URL and loads that page', async () => {
    const requests = recordProductRequests();
    const { user } = renderApp('/shop');
    await waitForResults();
    await user.click(await screen.findByRole('button', { name: 'Page 2' }));
    expect(currentPath()).toBe('/shop?page=2');
    await waitFor(() => expect(shownNames()).toHaveLength(3)); // 15 - 12
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    expect(requests.at(-1)).toContain('page=2');
  });

  it('starts from the URL: /shop?category=men shows the category with its sub-categories', async () => {
    renderApp('/shop?category=men');
    await waitForResults();
    expect(await screen.findByRole('heading', { level: 1, name: 'Men' })).toBeInTheDocument();
    expect(shownNames().sort()).toEqual(['Leather Boot', 'Running Shoe']);
    expect(screen.getByText('2 products')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent(
      'Home / Shop / Men',
    );
  });

  it('sorting updates the URL, goes back to page 1 and refetches', async () => {
    const { user } = renderApp('/shop?page=2');
    await waitForResults();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Sort by' }), 'price_asc');
    expect(currentPath()).toBe('/shop?sort=price_asc'); // page removed
    await waitFor(() => expect(shownNames()[0]).toBe('Product 4')); // cheapest: Rs 1,400
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('price_asc');
  });

  it('sidebar filters update the URL and the results', async () => {
    const { user } = renderApp('/shop');
    await waitForResults();
    const sidebar = screen.getByRole('complementary', { name: 'Filters' });
    await user.click(within(sidebar).getByRole('radio', { name: '4★ & up' }));
    expect(currentPath()).toBe('/shop?rating=4');
    await waitFor(() => expect(shownNames()).toEqual(['Running Shoe', 'Leather Boot']));

    await user.click(within(sidebar).getByRole('checkbox', { name: 'In stock only' }));
    expect(currentPath()).toBe('/shop?rating=4&inStock=true');
    await waitFor(() => expect(shownNames()).toEqual(['Running Shoe']));
    expect(screen.getByText('1 product')).toBeInTheDocument(); // singular
  });

  it('the price filter is debounced and refetches once', async () => {
    const requests = recordProductRequests();
    const { user } = renderApp('/shop');
    await waitForResults();
    const before = requests.length;
    const sidebar = screen.getByRole('complementary', { name: 'Filters' });
    await user.type(within(sidebar).getByRole('spinbutton', { name: 'Minimum price' }), '5000');
    await waitFor(() => expect(currentPath()).toBe('/shop?minPrice=5000'));
    await waitFor(() => expect(shownNames()).toEqual(['Wireless Headphones', 'Leather Boot']));
    expect(requests.length - before).toBe(1); // one request for "5000", none for 5/50/500
  });

  it('search waits for a pause, then searches and shows the words in the title', async () => {
    const { user } = renderApp('/shop?page=2');
    await waitForResults();
    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'boot');
    expect(currentPath()).toBe('/shop?page=2'); // not yet: still typing
    await waitFor(() => expect(currentPath()).toBe('/shop?keyword=boot'));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Results for “boot”' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(shownNames()).toEqual(['Leather Boot']));
  });

  it('shows an empty state that clears all filters', async () => {
    const { user } = renderApp('/shop?keyword=zzz&rating=4');
    expect(await screen.findByRole('heading', { name: 'No products found' })).toBeInTheDocument();
    expect(screen.getByText('0 products')).toBeInTheDocument();
    // The search box starts with the keyword from the URL
    expect(screen.getByRole('searchbox', { name: 'Search products' })).toHaveValue('zzz');
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(currentPath()).toBe('/shop');
    await waitFor(() => expect(shownNames()).toHaveLength(12));
    expect(screen.getByRole('searchbox', { name: 'Search products' })).toHaveValue(''); // synced
  });

  it('shows an error with "Try again" that loads again', async () => {
    server.use(http.get(url('/products'), () => fail(500, 'Something went wrong'), { once: true }));
    const { user } = renderApp('/shop');
    expect(
      await screen.findByRole('heading', { name: 'Could not load products' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(shownNames()).toHaveLength(12));
  });

  it('still works when the brands cannot be loaded (brand filter hidden)', async () => {
    server.use(http.get(url('/products/brands'), () => fail(500, 'down')));
    renderApp('/shop');
    await waitForResults();
    expect(screen.queryByRole('combobox', { name: 'Brand' })).not.toBeInTheDocument();
  });

  it('opens the filter drawer on small screens and closes it in three ways', async () => {
    const { user, store } = renderApp('/shop');
    await waitForResults();
    await user.click(screen.getByRole('button', { name: 'Filters' }));
    const drawer = screen.getByRole('dialog', { name: 'Filters' });
    expect(store.getState().ui.filterDrawerOpen).toBe(true);
    await user.click(within(drawer).getByRole('button', { name: 'Women' }));
    expect(currentPath()).toBe('/shop?category=women');
    await waitFor(() =>
      expect(within(drawer).getByRole('button', { name: 'Show 12 results' })).toBeInTheDocument(),
    );
    await user.click(within(drawer).getByRole('button', { name: 'Show 12 results' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Filters' }));
    await user.click(screen.getByRole('button', { name: 'Close filters' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Filters' }));
    await user.click(screen.getByRole('dialog', { name: 'Filters' })); // inside: stays open
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Filters' }));
    await user.click(screen.getByRole('dialog').parentElement); // the dark backdrop
    expect(store.getState().ui.filterDrawerOpen).toBe(false);
  });

  it('the Navbar links to the shop', async () => {
    const { user } = renderApp('/');
    await user.click(screen.getAllByRole('link', { name: 'Shop' })[0]);
    expect(currentPath()).toBe('/shop');
  });
});
