/**
 * src/pages/public/ProductDetailPage.jsx – one product (/product/:slug).
 *
 * WHAT: Image gallery, brand, name, rating, price, stock status, a quantity selector, the
 *       description and specifications, customer reviews and "You may also like".
 * DATA: GET /api/products/:slug (the slug comes from the URL via useParams), then
 *       GET /api/products?category=<its category>&limit=5 for related products.
 * UI STATES: loading (skeleton) → not found (404) / error (Try again) → the product.
 * KEY TRICK: the details are a separate component rendered with key={product._id}. When you
 *       open ANOTHER product (e.g. from "You may also like"), the key changes, so React
 *       throws the old component away and starts a fresh one: the chosen image and quantity
 *       reset to the defaults without any extra code.
 * USED BY: routes/AppRoutes.jsx (public route /product/:slug); ProductCard links here.
 * BRANCH 14: "Add to cart" and "Buy now" (with the chosen quantity), plus the wishlist button.
 * BRANCH 16: <ReviewSection> (list + write/edit/delete a review). After a review change it
 *       calls reloadProduct(), which re-reads the product WITHOUT the loading skeleton, so the
 *       stars and the review count at the top update and the review section keeps its state.
 */
import { useCallback, useEffect, useState } from 'react';
import { cn } from 'cn';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableRow } from '@/components/ui/table';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'sonner';
import { Heart, PackageX, ShoppingCart } from 'lucide-react';
import { productApi } from '../../api/productApi';
import { thumb } from '../../utils/format';
import { LOW_STOCK, MAX_CART_QTY } from '../../utils/constants';
import PriceTag from '../../components/common/PriceTag';
import RatingStars from '../../components/common/RatingStars';
import QuantitySelector from '../../components/common/QuantitySelector';
import Button from '../../components/common/Button';
import Skeleton from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import ProductGrid from '../../components/product/ProductGrid';
import ReviewSection from '../../components/product/ReviewSection'; // branch 16
import { addGuestToCart, addToCart, selectCartUpdating } from '../../store/slices/cartSlice';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { setCartDrawerOpen } from '../../store/slices/uiSlice';
import { selectWishlist, toggleWishlist } from '../../store/slices/wishlistSlice';
import useCustomerAction from '../../hooks/useCustomerAction';
import { CUSTOMER_ACCOUNTS_ENABLED } from '../../config/features';

// "In stock" (green), "Only 3 left" (amber) or "Out of stock" (red)
function StockStatus({ stock }) {
  if (stock <= 0) return <p className="mt-3 text-sm font-semibold text-danger">Out of stock</p>;
  if (stock <= LOW_STOCK)
    return <p className="mt-3 text-sm font-semibold text-warning">Only {stock} left</p>;
  return <p className="mt-3 text-sm font-semibold text-success">In stock</p>;
}

// Everything about ONE loaded product. Its local state (image, quantity) belongs to it.
function ProductDetails({ product, onRatingChange }) {
  const [activeImage, setActiveImage] = useState(0);
  const [qty, setQty] = useState(1);
  const navigate = useNavigate();

  const outOfStock = product.stock <= 0;
  const showSampleRating = !product.ratingCount && product.sampleRatingCount > 0;
  const ratingValue = showSampleRating ? product.sampleRatingAverage : product.ratingAverage;
  const ratingCount = showSampleRating ? product.sampleRatingCount : product.ratingCount;
  // BR-04: at most 10 per cart line, and never more than what is in stock
  const maxQty = Math.min(MAX_CART_QTY, product.stock);
  const images = product.images || [];

  // ----- branch 14: cart + wishlist -----
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const requireCustomer = useCustomerAction(); // admin → toast
  const updating = useSelector(selectCartUpdating);
  const { productIds } = useSelector(selectWishlist);
  const inWishlist = productIds.includes(String(product._id));

  // Send the CHOSEN quantity. The server adds it to what is already in the cart and refuses
  // (with a message we show) if the total would pass 10 or the stock.
  const handleAdd = async () => {
    if (user && !requireCustomer()) return;
    try {
      if (user) {
        await dispatch(addToCart({ productId: product._id, quantity: qty })).unwrap();
      } else {
        await dispatch(addGuestToCart({ product, quantity: qty })).unwrap();
      }
      toast.success('Added to cart');
    } catch (err) {
      toast.error(err.message);
    }
  };
  const handleBuyNow = async () => {
    if (user && !requireCustomer()) return;
    try {
      if (user) {
        await dispatch(addToCart({ productId: product._id, quantity: qty })).unwrap();
      } else {
        await dispatch(addGuestToCart({ product, quantity: qty })).unwrap();
      }
      dispatch(setCartDrawerOpen(false));
      navigate('/checkout');
    } catch (err) {
      toast.error(err.message);
    }
  };
  const handleWishlist = async () => {
    if (!requireCustomer()) return;
    try {
      const res = await dispatch(toggleWishlist(product._id)).unwrap();
      toast.success(res.added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <>
      <nav className="mb-4 text-sm text-gray-500" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-primary">
          Home
        </Link>{' '}
        /{' '}
        {product.category && (
          <>
            <Link to={`/shop?category=${product.category.slug}`} className="hover:text-primary">
              {product.category.name}
            </Link>{' '}
            /{' '}
          </>
        )}
        <span className="text-gray-700">{product.name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-2">
        {/* ---- Gallery: one big image + small buttons to switch ---- */}
        <div>
          <Card className="aspect-square gap-0 overflow-hidden py-0">
            <img
              src={thumb(images[activeImage]?.url, 900)}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </Card>
          {images.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {images.map((img, i) => (
                <button
                  key={img._id || img.publicId || img.url}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  aria-label={`Show image ${i + 1}`}
                  aria-pressed={i === activeImage}
                  className={cn(
                    'h-16 w-16 overflow-hidden rounded-lg border-2 transition-colors',
                    i === activeImage ? 'border-primary' : 'border-transparent hover:border-input',
                  )}
                >
                  <img src={thumb(img.url, 120)} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ---- Information and buying ---- */}
        <div>
          {product.brand && (
            <p className="text-sm tracking-wide text-gray-500 uppercase">{product.brand}</p>
          )}
          <h1 className="mt-1 text-2xl sm:text-3xl">{product.name}</h1>
          <div className="mt-2">
            <RatingStars value={ratingValue} count={ratingCount} />
            {showSampleRating && (
              <p className="text-xs text-muted-foreground">Sample rating from generated previews</p>
            )}
          </div>
          <div className="mt-4">
            <PriceTag price={product.price} compareAtPrice={product.compareAtPrice} large />
          </div>
          <StockStatus stock={product.stock} />

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {/* No quantity to choose when nothing is in stock */}
            {!outOfStock && <QuantitySelector value={qty} max={maxQty} onChange={setQty} />}
            <div className="flex min-w-48 flex-col gap-2">
              <Button onClick={handleAdd} disabled={outOfStock} loading={updating}>
                <ShoppingCart size={18} aria-hidden="true" />{' '}
                {outOfStock ? 'Out of stock' : 'Add to cart'}
              </Button>
              <Button
                variant="secondary"
                onClick={handleBuyNow}
                disabled={outOfStock}
                loading={updating}
              >
                Buy now
              </Button>
            </div>
            {/* Branch 14: aria-pressed tells screen readers whether it is "on" */}
            {CUSTOMER_ACCOUNTS_ENABLED && (
              <Button
                variant="secondary"
                onClick={handleWishlist}
                aria-label="Save to wishlist"
                aria-pressed={inWishlist}
              >
                <Heart
                  size={18}
                  aria-hidden="true"
                  className={inWishlist ? 'fill-danger text-danger' : ''}
                />
              </Button>
            )}
          </div>
          <div className="mt-8">
            <h2 className="mb-2 text-lg">Description</h2>
            {/* whitespace-pre-line keeps the line breaks the admin typed */}
            <p className="leading-relaxed whitespace-pre-line text-gray-700">
              {product.description}
            </p>
          </div>

          {product.specifications?.length > 0 && (
            <div className="mt-6">
              <h2 className="mb-2 text-lg">Specifications</h2>
              <Table>
                <TableBody>
                  {product.specifications.map((s) => (
                    <TableRow key={s.key}>
                      <TableHead scope="row" className="w-1/3 font-normal text-muted-foreground">
                        {s.key}
                      </TableHead>
                      <TableCell className="whitespace-normal">{s.value}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>

      {/* Branch 16: reviews. onRatingChange re-fetches the product, so the stars and the
          review count at the top update after a review is written, edited or deleted. */}
      <ReviewSection product={product} onRatingChange={onRatingChange} />
    </>
  );
}

export default function ProductDetailPage() {
  // useParams reads the :slug part of the route path /product/:slug
  const { slug } = useParams();
  const [attempt, setAttempt] = useState(0); // "Try again" bumps it to reload
  const requestKey = `${slug}#${attempt}`;
  // Same "which request is this the answer to?" pattern as ShopPage (see the concept doc 13)
  const [result, setResult] = useState({ key: null, product: null, error: null });
  const [related, setRelated] = useState({ slug: null, list: [] });

  useEffect(() => {
    let ignore = false;
    const key = `${slug}#${attempt}`;
    productApi
      .getBySlug(slug)
      .then((res) => {
        if (ignore) return;
        const product = res.data;
        setResult({ key, product, error: null });
        // Related products: same category, without this one (ask for 5, keep 4)
        if (!product.category?.slug) return;
        productApi
          .list({ category: product.category.slug, limit: 5 })
          .then((list) => {
            if (!ignore)
              setRelated({ slug, list: list.data.filter((p) => p.slug !== slug).slice(0, 4) });
          })
          .catch(() => {}); // "You may also like" is optional: no error message
      })
      .catch((err) => {
        if (!ignore) setResult({ key, product: null, error: err });
      });
    return () => {
      ignore = true;
    };
  }, [slug, attempt]);

  // Branch 16: re-read the product after a review change (the server recalculates its
  // ratingAverage/ratingCount). Only the product is swapped: same request key, so no skeleton,
  // and same _id, so <ProductDetails> keeps its state. A failed reload just keeps the old data
  // (ReviewSection catches the rejected promise).
  const reloadProduct = useCallback(
    () =>
      productApi.getBySlug(slug).then((res) => {
        setResult((cur) =>
          cur.product && cur.product._id === res.data._id ? { ...cur, product: res.data } : cur,
        );
      }),
    [slug],
  );

  // ---- Loading: the page's shape in grey ----
  if (result.key !== requestKey) {
    return (
      <div className="container-page py-8" aria-busy="true" data-testid="product-skeleton">
        <div className="grid gap-8 md:grid-cols-2">
          <Skeleton className="aspect-square" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-24" />
            <Skeleton className="h-11 w-48" />
          </div>
        </div>
      </div>
    );
  }

  // ---- Not found (404) or another error ----
  if (result.error) {
    const notFound = result.error.status === 404;
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={PackageX}
          title={notFound ? 'Product not found' : 'Could not load this product'}
          message={
            notFound
              ? 'This product does not exist or is no longer available.'
              : result.error.message
          }
          action={
            notFound ? (
              <Link to="/shop" className="link">
                Back to shop
              </Link>
            ) : (
              <Button onClick={() => setAttempt((n) => n + 1)}>Try again</Button>
            )
          }
        />
      </div>
    );
  }

  const relatedProducts = related.slug === slug ? related.list : [];
  return (
    <div className="container-page py-8">
      <ProductDetails
        key={result.product._id}
        product={result.product}
        onRatingChange={reloadProduct}
      />

      {relatedProducts.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-5">You may also like</h2>
          <ProductGrid products={relatedProducts} />
        </section>
      )}
    </div>
  );
}
