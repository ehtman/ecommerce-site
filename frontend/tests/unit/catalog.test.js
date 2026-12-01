/**
 * Unit tests for the catalog's plain logic (branch 13): price helpers, the category slice,
 * the filter-drawer flag, and the product/category API clients against the MSW mock API.
 */
import { http, HttpResponse } from 'msw';
import categoryReducer, {
  childCategories,
  fetchCategories,
  selectCategories,
  selectCategoryStatus,
  topCategories,
} from '../../src/store/slices/categorySlice';
import uiReducer, { selectFilterDrawerOpen, setFilterDrawer } from '../../src/store/slices/uiSlice';
import { setupStore } from '../../src/store';
import { setupInterceptors } from '../../src/api/axios';
import { productApi } from '../../src/api/productApi';
import { categoryApi } from '../../src/api/shopApi';
import { discountPercent, formatPrice, thumb } from '../../src/utils/format';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';
import { categories, runningShoe } from '../msw/fixtures/catalog';

// A real store with the interceptors attached (so `res` is the envelope, errors are simple)
const makeStore = (preloadedState) => {
  const store = setupStore(preloadedState);
  onTestFinished(setupInterceptors(store, () => {}));
  return store;
};

describe('format helpers (catalog)', () => {
  it('formatPrice shows whole rupees with thousands separators', () => {
    expect(formatPrice(1200)).toBe('Rs 1,200');
    expect(formatPrice(0)).toBe('Rs 0');
    expect(formatPrice(undefined)).toBe('Rs 0'); // never "Rs NaN"
  });

  it('discountPercent is the rounded saving, or 0 when not on sale', () => {
    expect(discountPercent(2400, 3000)).toBe(20);
    expect(discountPercent(999, 1000)).toBe(0); // 0.1% rounds to 0
    expect(discountPercent(3000, 3000)).toBe(0);
    expect(discountPercent(3000, undefined)).toBe(0);
  });

  it('thumb asks Cloudinary for a resized copy and leaves other URLs alone', () => {
    expect(thumb('https://res.cloudinary.com/demo/image/upload/a.jpg', 120)).toBe(
      'https://res.cloudinary.com/demo/image/upload/w_120,h_120,c_fill,f_auto,q_auto/a.jpg',
    );
    expect(thumb('https://example.com/a.jpg')).toBe('https://example.com/a.jpg');
    expect(thumb(undefined)).toBeUndefined();
  });
});

describe('categorySlice', () => {
  it('starts empty and idle', () => {
    expect(categoryReducer(undefined, { type: '@@init' })).toEqual({ list: [], status: 'idle' });
  });

  it('pending → loading, fulfilled → list + loaded, rejected → idle again', () => {
    const loading = categoryReducer(undefined, { type: fetchCategories.pending.type });
    expect(loading.status).toBe('loading');
    const loaded = categoryReducer(loading, {
      type: fetchCategories.fulfilled.type,
      payload: categories,
    });
    expect(loaded).toEqual({ list: categories, status: 'loaded' });
    expect(categoryReducer(loading, { type: fetchCategories.rejected.type }).status).toBe('idle');
  });

  it('fetchCategories loads from the API once and is skipped afterwards', async () => {
    const store = makeStore();
    let calls = 0;
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'GET' && request.url.endsWith('/categories')) calls += 1;
    });
    onTestFinished(() => server.events.removeAllListeners());

    await store.dispatch(fetchCategories());
    expect(selectCategories(store.getState())).toEqual(categories);
    expect(selectCategoryStatus(store.getState())).toBe('loaded');

    // The `condition` cancels the second call: no request at all
    const second = await store.dispatch(fetchCategories());
    expect(second.meta.condition).toBe(true);
    expect(calls).toBe(1);
  });

  it('a failed load goes back to idle so a later page can retry', async () => {
    server.use(http.get(url('/categories'), () => fail(500, 'Server error')));
    const store = makeStore();
    await store.dispatch(fetchCategories());
    expect(store.getState().category).toEqual({ list: [], status: 'idle' });
  });

  it('builds the two-level tree', () => {
    expect(topCategories(categories).map((c) => c.slug)).toEqual(['men', 'women', 'electronics']);
    expect(childCategories(categories, 'cat-men').map((c) => c.slug)).toEqual(['men-shoes']);
    expect(childCategories(categories, 'cat-women')).toEqual([]);
  });
});

describe('uiSlice – filter drawer', () => {
  it('opens and closes', () => {
    const open = uiReducer(undefined, setFilterDrawer(true));
    expect(selectFilterDrawerOpen({ ui: open })).toBe(true);
    expect(uiReducer(open, setFilterDrawer(false)).filterDrawerOpen).toBe(false);
  });
});

describe('productApi and categoryApi', () => {
  it('list sends the filters as query params and returns data + meta', async () => {
    makeStore();
    let seen;
    server.use(
      http.get(url('/products'), ({ request }) => {
        seen = new URL(request.url).searchParams;
        return HttpResponse.json(
          {
            success: true,
            message: 'ok',
            data: [],
            meta: { page: 2, limit: 12, total: 0, pages: 1 },
          },
          { headers: { 'Access-Control-Allow-Origin': 'http://localhost:5173' } },
        );
      }),
    );
    const res = await productApi.list({ sort: 'price_asc', page: 2 });
    expect(seen.get('sort')).toBe('price_asc');
    expect(seen.get('page')).toBe('2');
    expect(res.meta.page).toBe(2);
  });

  it('getBySlug returns the product, or rejects with a 404 error', async () => {
    makeStore();
    const res = await productApi.getBySlug(runningShoe.slug);
    expect(res.data.name).toBe('Running Shoe');
    expect(res.data.category.slug).toBe('men-shoes'); // populated
    await expect(productApi.getBySlug('nope')).rejects.toMatchObject({
      status: 404,
      message: 'Product not found',
    });
  });

  it('brands and categories', async () => {
    makeStore();
    expect((await productApi.brands()).data).toContain('Nike');
    expect((await categoryApi.list()).data).toHaveLength(categories.length);
  });
});
