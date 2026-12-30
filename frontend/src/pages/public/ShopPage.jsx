/**
 * src/pages/public/ShopPage.jsx – the product list (/shop) with search, filters, sort and pages.
 *
 * WHAT: GET /api/products with the filters from the URL, shown as a grid, plus:
 *       a search box, a filter sidebar (a drawer on phones), a sort menu and pagination.
 * THE BIG IDEA – "the URL is the state": every filter lives in the query string, e.g.
 *       /shop?category=men&minPrice=1000&sort=price_asc&page=2
 *       Changing a filter only changes the URL (setParam). The page then reads the URL and
 *       loads the products for it. Result: reload, bookmarks, shared links and the
 *       browser's Back button all "just work", and there is ONE place the filters live.
 * UI STATES: loading (skeleton cards) → error (message + "Try again") → empty ("No products
 *       found" + "Clear filters") → success (grid + pagination).
 * USED BY: routes/AppRoutes.jsx (public route /shop).
 * SEE: docs/concepts/12-url-state-and-debouncing.md, docs/concepts/13-data-fetching-and-ui-states.md
 */
import { useCallback, useEffect, useState } from 'react';
import { Button as UIButton } from '@/components/ui/button';
import { Input as UIInput } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { productApi } from '../../api/productApi';
import { fetchCategories, selectCategories } from '../../store/slices/categorySlice';
import { selectFilterDrawerOpen, setFilterDrawer } from '../../store/slices/uiSlice';
import { useDebouncedParam } from '../../hooks/useDebounce';
import { PRODUCTS_PER_PAGE, SEARCH_DEBOUNCE_MS, SORT_OPTIONS } from '../../utils/constants';
import ProductGrid from '../../components/product/ProductGrid';
import FilterSidebar from '../../components/product/FilterSidebar';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';

const EMPTY_META = { total: 0, page: 1, pages: 1 };

export default function ShopPage() {
  // useSearchParams = useState for the URL's query string. `params` is a URLSearchParams
  // (params.get('sort') → 'price_asc' or null); setParams(next) changes the URL (and adds
  // a browser history entry, so Back undoes the last filter change).
  const [params, setParams] = useSearchParams();
  const dispatch = useDispatch();
  const categories = useSelector(selectCategories);
  const drawerOpen = useSelector(selectFilterDrawerOpen);

  // `query` is the query string as TEXT ("category=men&page=2"). Text compares by value,
  // so effects that depend on it re-run only when a filter really changed.
  const query = params.toString();
  // Bumped by the "Try again" button to load the same URL once more
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${query}#${attempt}`;

  // The last finished request: WHICH request it answered (key) and what came back.
  // "Loading" is then simply "the last answer is not for the current request yet". This
  // way the effect never has to call setLoading(true) itself, and an old answer can never
  // be shown for a new filter.
  const [result, setResult] = useState({ key: null, products: [], meta: EMPTY_META, error: '' });
  const loading = result.key !== requestKey;

  const [brands, setBrands] = useState([]);

  useEffect(() => {
    dispatch(fetchCategories()); // shared list, loaded once (see categorySlice)
  }, [dispatch]);

  // While the phone drawer is open, the Escape key closes it (like Modal.jsx). The listener
  // is on the whole document because the focus may be anywhere; the cleanup removes it again.
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') dispatch(setFilterDrawer(false));
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, dispatch]);

  // The brand filter's options; if this fails the brand filter simply stays hidden
  useEffect(() => {
    productApi
      .brands()
      .then((res) => setBrands(res.data))
      .catch(() => {});
  }, []);

  // Load the products for the current URL. Runs again whenever the query (or attempt) changes.
  useEffect(() => {
    let ignore = false; // see HomePage: drop answers that arrive after the next request started
    const key = `${query}#${attempt}`;
    // Object.fromEntries turns the URL pairs into an object: "page=2&sort=rating" →
    // { page: '2', sort: 'rating' }. Our default page size comes first, so a ?limit in the
    // URL would win. The server ignores any name it does not know (a whitelist).
    const filters = Object.fromEntries(new URLSearchParams(query));
    productApi
      .list({ limit: PRODUCTS_PER_PAGE, ...filters })
      .then((res) => {
        if (!ignore)
          setResult({ key, products: res.data, meta: res.meta || EMPTY_META, error: '' });
      })
      .catch((err) => {
        if (!ignore) setResult({ key, products: [], meta: EMPTY_META, error: err.message });
      });
    return () => {
      ignore = true;
    };
  }, [query, attempt]);

  /**
   * Change ONE filter in the URL. An empty value removes it (?rating= would be noise).
   * Any change except the page itself goes back to page 1: page 3 of "all products" may
   * not exist for "men's shoes", and new results should start at the top.
   * useCallback keeps the same function between renders while `params` stays the same.
   */
  const setParam = useCallback(
    (name, value) => {
      const next = new URLSearchParams(params); // a COPY: never change the current params
      if (value) next.set(name, value);
      else next.delete(name);
      if (name !== 'page') next.delete('page');
      setParams(next);
    },
    [params, setParams],
  );

  const clearFilters = () => setParams({}); // an empty object = no query string at all

  // The search box: typed text is debounced, then written to ?keyword= exactly as typed.
  // (Don't .trim() here: the hook stops writing once the URL equals the box, so a changed
  // value would be written again and again. The server trims the keyword itself.)
  const [search, setSearch] = useDebouncedParam(
    params.get('keyword') || '',
    (value) => setParam('keyword', value),
    SEARCH_DEBOUNCE_MS,
  );

  const goToPage = (page) => {
    setParam('page', String(page));
    // Jump back to the top of the results. `?.()` = only call it if the browser has it.
    document.getElementById('results')?.scrollIntoView?.({ behavior: 'smooth' });
  };

  // Title: the search words, the category name, or "All products"
  const keyword = params.get('keyword');
  const category = categories.find((c) => c.slug === params.get('category'));
  const title = keyword ? `Results for “${keyword}”` : category?.name || 'All products';
  const { products, meta, error } = result;

  // Rendered twice: in the desktop column and in the phone drawer
  const sidebar = (
    <FilterSidebar params={params} setParam={setParam} brands={brands} onClear={clearFilters} />
  );

  return (
    <div className="container-page py-8">
      <nav className="mb-2 text-sm text-gray-500" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-primary">
          Home
        </Link>{' '}
        /{' '}
        <Link to="/shop" className="hover:text-primary">
          Shop
        </Link>
        {category && <span className="text-gray-700"> / {category.name}</span>}
      </nav>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl">{title}</h1>
          {/* aria-live: screen readers announce the new count after each filter change */}
          <p className="text-sm text-gray-500" aria-live="polite">
            {loading ? 'Loading products…' : `${meta.total} product${meta.total === 1 ? '' : 's'}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* role="search" marks this as the page's search area for assistive tech */}
          <div role="search" className="relative">
            <Search
              size={16}
              aria-hidden="true"
              className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400"
            />
            <UIInput
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products…"
              aria-label="Search products"
              maxLength={100} // the server only reads the first 100 characters
              className="w-56 bg-white pl-9"
            />
          </div>
          <UIButton
            type="button"
            variant="outline"
            onClick={() => dispatch(setFilterDrawer(true))}
            className="bg-white lg:hidden"
          >
            <SlidersHorizontal aria-hidden="true" /> Filters
          </UIButton>
          <NativeSelect
            value={params.get('sort') || 'newest'}
            onChange={(e) => setParam('sort', e.target.value)}
            className="bg-white"
            aria-label="Sort by"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        {/* Desktop: the filters in a left column (hidden below 1024px) */}
        <aside className="hidden lg:block" aria-label="Filters">
          {sidebar}
        </aside>

        <div id="results">
          {!loading && error && (
            <EmptyState
              title="Could not load products"
              message={error}
              action={<Button onClick={() => setAttempt((n) => n + 1)}>Try again</Button>}
            />
          )}
          {!loading && !error && products.length === 0 && (
            <EmptyState
              icon={Search}
              title="No products found"
              message="Try other words, or change or clear your filters."
              action={<Button onClick={clearFilters}>Clear filters</Button>}
            />
          )}
          {(loading || products.length > 0) && (
            <ProductGrid
              products={products}
              loading={loading}
              withSidebar
              skeletons={6}
              showPurchaseActions={false}
            />
          )}
          {!loading && !error && (
            <Pagination page={meta.page} pages={meta.pages} onChange={goToPage} />
          )}
        </div>
      </div>

      {/* Phones and tablets: the same filters in a drawer that slides in from the right */}
      {drawerOpen && (
        // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
        <div
          className="fixed inset-0 z-50 bg-black/50 animate-in fade-in-0 lg:hidden"
          onClick={() => dispatch(setFilterDrawer(false))} // a click on the dark backdrop closes it
        >
          {/* The panel only stops clicks from reaching the backdrop; the real controls
              inside are buttons and inputs. */}
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filters"
            className="ml-auto h-full w-80 max-w-[85%] overflow-y-auto border-l bg-white p-5 shadow-lg animate-in slide-in-from-right"
            onClick={(e) => e.stopPropagation()} // clicks inside the panel must not close it
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg">Filters</h2>
              <UIButton
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => dispatch(setFilterDrawer(false))}
                aria-label="Close filters"
              >
                <X className="size-5" />
              </UIButton>
            </div>
            {sidebar}
            <Button className="mt-6 w-full" onClick={() => dispatch(setFilterDrawer(false))}>
              Show {meta.total} results
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
