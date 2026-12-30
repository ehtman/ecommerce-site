/**
 * src/pages/public/HomePage.jsx – the home page (/): hero, categories, featured products and
 * new arrivals.
 *
 * WHAT: 1) A hero banner with a call-to-action that depends on who you are (branch 11).
 *       2) "Shop by category" tiles from the shared category list (Redux, categorySlice).
 *       3) "Featured products" and "New arrivals", loaded from GET /api/products.
 * DATA: Both product rows load TOGETHER with Promise.all (two requests in parallel, one
 *       loading state). While they load, ONE row of 4 skeleton cards shows the layout.
 * WHY LOCAL STATE for products? Only this page shows these two lists. Categories are in
 *       Redux because the shop page (and later the Navbar) needs them too.
 * USED BY: routes/AppRoutes.jsx.
 * SEE: docs/concepts/13-data-fetching-and-ui-states.md
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cn } from 'cn';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useDispatch, useSelector } from 'react-redux';
import { Banknote, PackageSearch, RotateCcw, Truck } from 'lucide-react';
import { selectCurrentUser } from '../../store/slices/authSlice';
import {
  fetchCategories,
  selectCategories,
  selectCategoryStatus,
  topCategories,
} from '../../store/slices/categorySlice';
import { productApi } from '../../api/productApi';
import { HOME_SECTION_LIMIT, ROLES } from '../../utils/constants';
import ProductGrid from '../../components/product/ProductGrid';
import EmptyState from '../../components/common/EmptyState';
import Skeleton from '../../components/common/Skeleton';
import { CUSTOMER_ACCOUNTS_ENABLED } from '../../config/features';

// A titled block with an optional "View all →" link on the right
function Section({ title, link, children }) {
  return (
    <section className="container-page py-8 md:py-12">
      <div className="mb-5 flex items-end justify-between gap-3">
        <h2>{title}</h2>
        {link && (
          <Link to={link} className="link text-sm">
            View all →
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

// The three promises of the store, shown as small cards under the products
const BENEFITS = [
  { icon: Truck, title: 'Free shipping', text: 'On orders over Rs 5,000' },
  { icon: Banknote, title: 'Cash on delivery', text: 'Pay when your order arrives' },
  { icon: RotateCcw, title: 'Easy returns', text: '7-day hassle-free returns' },
];

export default function HomePage() {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const categories = useSelector(selectCategories);
  const categoryStatus = useSelector(selectCategoryStatus);

  // One state object for the whole request: status 'loading' → 'ready' | 'error'
  const [rows, setRows] = useState({ status: 'loading', featured: [], newest: [] });

  // Load the shared categories (the thunk's `condition` skips this if they are already loaded)
  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  // Load both product rows once, when the page appears (empty dependency array = on mount)
  useEffect(() => {
    // `ignore` protects against a late answer: if the user leaves the page before the
    // server answers, the cleanup sets it to true and we don't update an unmounted page.
    let ignore = false;
    Promise.all([
      productApi.list({ isFeatured: true, limit: HOME_SECTION_LIMIT }),
      productApi.list({ sort: 'newest', limit: HOME_SECTION_LIMIT }),
    ])
      .then(([featured, newest]) => {
        if (!ignore) setRows({ status: 'ready', featured: featured.data, newest: newest.data });
      })
      .catch(() => {
        if (!ignore) setRows({ status: 'error', featured: [], newest: [] });
      });
    return () => {
      ignore = true;
    };
  }, []);

  // Pick the main hero button for the current visitor (conditional rendering with plain JS)
  let cta = CUSTOMER_ACCOUNTS_ENABLED
    ? { to: '/register', label: 'Create an account' }
    : { to: '/shop', label: 'Shop now' };
  if (user) {
    cta =
      user.role === ROLES.ADMIN
        ? { to: '/admin', label: 'Open admin panel' }
        : CUSTOMER_ACCOUNTS_ENABLED
          ? { to: '/account/profile', label: 'Go to my account' }
          : { to: '/shop', label: 'Shop now' };
  }

  const tiles = topCategories(categories).slice(0, 6); // at most 6 tiles (one row on desktop)
  const loading = rows.status === 'loading';

  return (
    <>
      {/* Hero: a big welcome banner (bg-linear-to-br = Tailwind v4 gradient) */}
      <section className="bg-linear-to-br from-blue-600 to-blue-800 text-white">
        <div className="container-page py-16 md:py-24">
          <p className="mb-3 text-sm font-semibold tracking-wide text-blue-100 uppercase">
            New season, new deals
          </p>
          <h1 className="max-w-2xl text-4xl font-bold md:text-5xl">
            {user ? `Welcome, ${user.name}!` : 'Everything you love, delivered to your door.'}
          </h1>
          <p className="mt-4 max-w-xl text-blue-100">
            Free shipping on orders over Rs 5,000. Pay with cash on delivery anywhere in Pakistan.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/shop"
              className={cn(
                buttonVariants({ size: 'lg' }),
                'min-h-11 bg-white px-6 font-semibold text-primary hover:bg-blue-50',
              )}
            >
              Shop now
            </Link>
            <Link
              to={cta.to}
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                'min-h-11 border-white/60 bg-transparent px-6 font-semibold text-white hover:bg-white/10 hover:text-white',
              )}
            >
              {cta.label}
            </Link>
          </div>
        </div>
      </section>

      {/* Categories: grey tiles while loading, nothing if there are none (or the load failed) */}
      {categoryStatus === 'loading' && (
        <Section title="Shop by category">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        </Section>
      )}
      {tiles.length > 0 && (
        <Section title="Shop by category" link="/shop">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {tiles.map((c) => (
              // The tile opens the shop already filtered: /shop?category=men
              <Link key={c._id} to={`/shop?category=${c.slug}`} className="group">
                <Card className="min-h-24 items-center justify-center gap-0 p-4 text-center font-semibold transition group-hover:border-primary group-hover:text-primary group-hover:shadow-md">
                  {c.name}
                </Card>
              </Link>
            ))}
          </div>
        </Section>
      )}

      <Section title="Featured products" link="/shop">
        {rows.status === 'error' && (
          <EmptyState
            title="Could not load products"
            message="Please check your connection and reload the page."
          />
        )}
        {rows.status === 'ready' && rows.featured.length === 0 && (
          <EmptyState
            icon={PackageSearch}
            title="No featured products yet"
            message="Browse the whole shop instead."
            action={
              <Link to="/shop" className="link">
                Go to the shop
              </Link>
            }
          />
        )}
        {(loading || rows.featured.length > 0) && (
          <ProductGrid
            products={rows.featured}
            loading={loading}
            skeletons={4}
            showPurchaseActions={false}
          />
        )}
      </Section>

      {/* New arrivals appear once loaded; one skeleton row above is enough to show the shape */}
      {rows.newest.length > 0 && (
        <Section title="New arrivals" link="/shop?sort=newest">
          <ProductGrid products={rows.newest} showPurchaseActions={false} />
        </Section>
      )}

      {/* Benefits */}
      <section className="container-page py-8">
        <div className="grid gap-4 sm:grid-cols-3">
          {BENEFITS.map(({ icon: Icon, title, text }) => (
            <Card key={title} className="flex-row items-center gap-4 p-5">
              <div className="rounded-lg bg-blue-50 p-3 text-primary">
                <Icon size={24} aria-hidden="true" />
              </div>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}
