/**
 * src/components/product/ProductGrid.jsx – a responsive grid of ProductCards (or skeletons).
 *
 * WHAT: <ProductGrid products={list} loading={isLoading} skeletons={6} withSidebar />
 *       While `loading`, it shows grey skeleton cards in the same grid, so the page keeps
 *       its shape and nothing jumps when the real cards arrive.
 * LAYOUT: 2 columns on phones, 3 on tablets, 4 on desktops (or 3 next to a filter sidebar).
 * USED BY: pages/public/HomePage.jsx, ShopPage.jsx, ProductDetailPage.jsx ("You may also like").
 * Empty lists are the PAGE's job: only the page knows the right message ("No products found").
 */
import ProductCard from './ProductCard';
import { CardSkeleton } from '../common/Skeleton';

export default function ProductGrid({
  products = [],
  loading = false,
  skeletons = 8,
  withSidebar = false,
  showPurchaseActions = true,
}) {
  const cols = withSidebar
    ? 'grid-cols-2 md:grid-cols-3'
    : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4';
  return (
    // aria-busy tells screen readers "this area is still loading"
    <div className={`grid gap-4 md:gap-6 ${cols}`} aria-busy={loading || undefined}>
      {loading
        ? Array.from({ length: skeletons }, (_, i) => <CardSkeleton key={i} />)
        : // key = something UNIQUE and STABLE per item, so React can match old and new cards
          products.map((p) => (
            <ProductCard
              key={p._id}
              product={p}
              showPurchaseActions={showPurchaseActions}
            />
          ))}
    </div>
  );
}
