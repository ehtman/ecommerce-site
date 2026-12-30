/**
 * src/components/product/ProductCard.jsx – one product in a grid: image, name, rating, price.
 *
 * WHAT: <ProductCard product={product} /> for one item of GET /api/products.
 *       The image and the name link to the product page (/product/<slug>).
 * WHY:  The same card is used on the home page, the shop page and under "You may also like".
 * USED BY: components/product/ProductGrid.jsx.
 * BRANCH 14: the wishlist heart and the "Add to cart" button (see handleAdd/handleWishlist).
 */
import { Link, useNavigate } from 'react-router-dom';
import { Button as UIButton } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'sonner';
import { Heart, ShoppingCart } from 'lucide-react';
import { discountPercent, thumb } from '../../utils/format';
import PriceTag from '../common/PriceTag';
import RatingStars from '../common/RatingStars';
import { addGuestToCart, addToCart, selectCartUpdating } from '../../store/slices/cartSlice';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { setCartDrawerOpen } from '../../store/slices/uiSlice';
import { selectIsInWishlist, toggleWishlist } from '../../store/slices/wishlistSlice';
import useCustomerAction from '../../hooks/useCustomerAction';
import { CUSTOMER_ACCOUNTS_ENABLED } from '../../config/features';

export default function ProductCard({
  product,
  showPurchaseActions = true,
  showWishlist = CUSTOMER_ACCOUNTS_ENABLED,
}) {
  const outOfStock = product.stock <= 0;
  const off = discountPercent(product.price, product.compareAtPrice);
  const link = `/product/${product.slug}`; // slugs are URL-safe, so no encoding is needed
  const hasCustomerRating = (product.ratingCount ?? 0) > 0;
  const showSampleRating = !hasCustomerRating && product.sampleRatingCount > 0;
  const ratingValue = showSampleRating ? product.sampleRatingAverage : product.ratingAverage;
  const ratingCount = showSampleRating ? product.sampleRatingCount : product.ratingCount;

  // ----- branch 14: cart + wishlist -----
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const requireCustomer = useCustomerAction(); // admin → toast
  const inWishlist = useSelector(selectIsInWishlist(product._id)); // filled or empty heart
  const updating = useSelector(selectCartUpdating); // a cart request is running

  // Add ONE of this product. The server adds it to an existing line (quantities add up) and
  // refuses with a clear message if that would pass 10 or the stock.
  const handleAdd = async () => {
    if (user && !requireCustomer()) return;
    try {
      if (user) {
        await dispatch(addToCart({ productId: product._id, quantity: 1 })).unwrap();
      } else {
        await dispatch(addGuestToCart({ product, quantity: 1 })).unwrap();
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
        await dispatch(addToCart({ productId: product._id, quantity: 1 })).unwrap();
      } else {
        await dispatch(addGuestToCart({ product, quantity: 1 })).unwrap();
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
    <Card asChild className="gap-0 overflow-hidden py-0 transition hover:shadow-md">
      <article>
        <div className="relative aspect-square bg-gray-100">
          {/* tabIndex={-1} + aria-hidden: the image link repeats the name link below, so
            keyboard and screen-reader users only meet ONE link per product */}
          <Link to={link} tabIndex={-1} aria-hidden="true">
            <img
              src={thumb(product.images?.[0]?.url, 400)} // `?.` = no crash when there are no images
              alt=""
              loading="lazy" // the browser downloads images only when they scroll into view
              className="h-full w-full object-cover"
            />
          </Link>
          {off > 0 && (
            <span className="absolute top-2 left-2 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
              -{off}%
            </span>
          )}
          {outOfStock && (
            <span className="absolute bottom-2 left-2 rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-white">
              Out of stock
            </span>
          )}
          {/* Branch 14: the heart. aria-pressed tells screen readers whether it is "on". */}
          {showWishlist && (
            <UIButton
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleWishlist}
              aria-label={`Save ${product.name} to wishlist`}
              aria-pressed={inWishlist}
              className="absolute top-2 right-2 rounded-full bg-white/90 shadow-sm hover:bg-white"
            >
              <Heart
                size={18}
                aria-hidden="true"
                className={inWishlist ? 'fill-danger text-danger' : 'text-gray-600'}
              />
            </UIButton>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
          {product.brand && (
            <p className="text-xs tracking-wide text-gray-500 uppercase">{product.brand}</p>
          )}
          {/* line-clamp-2: long names are cut after two lines with "…" so cards stay equal */}
          <h3 className="line-clamp-2 text-sm font-semibold sm:text-base">
            <Link to={link} className="hover:text-primary">
              {product.name}
            </Link>
          </h3>
          <RatingStars value={ratingValue} count={ratingCount} size={14} />
          {showSampleRating && <span className="text-xs text-muted-foreground">Sample rating</span>}
          {/* mt-auto pushes the price to the bottom, so prices line up across a row */}
          <div className="mt-auto pt-2">
            <PriceTag price={product.price} compareAtPrice={product.compareAtPrice} />
          </div>
          {/* Branch 14: disabled when sold out, or while another cart request is running */}
          {showPurchaseActions && (
            <div className="mt-2 flex flex-col gap-2">
              <UIButton
                type="button"
                onClick={handleAdd}
                disabled={outOfStock || updating}
                aria-label={
                  outOfStock ? `${product.name} is out of stock` : `Add ${product.name} to cart`
                }
                className="min-h-10 font-semibold hover:bg-primary-hover disabled:bg-gray-300 disabled:opacity-100"
              >
                <ShoppingCart size={16} aria-hidden="true" />{' '}
                {outOfStock ? 'Out of stock' : 'Add to cart'}
              </UIButton>
              <UIButton
                type="button"
                variant="outline"
                onClick={handleBuyNow}
                disabled={outOfStock || updating}
                aria-label={`Buy ${product.name} now`}
                className="min-h-10 font-semibold"
              >
                Buy now
              </UIButton>
            </div>
          )}
        </div>
      </article>
    </Card>
  );
}
