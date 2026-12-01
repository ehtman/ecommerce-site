/**
 * src/pages/customer/WishlistPage.jsx – saved products at /account/wishlist.
 *
 * WHAT: A grid of saved products. Each one can be moved to the cart or removed.
 * WHY:  "Save for later" without filling the cart. Prices shown are TODAY's prices from the
 *       server (the wishlist stores only product ids, never prices).
 * WHERE: ProtectedRoute → AccountLayout (the "Wishlist" tab) → THIS PAGE.
 *        Data: Redux `wishlist` (wishlistSlice); "Move to cart" also uses cartSlice.
 */
import { useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'sonner';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { fetchWishlist, selectWishlist, toggleWishlist } from '../../store/slices/wishlistSlice';
import { addToCart, selectCartUpdating } from '../../store/slices/cartSlice';
import { thumb } from '../../utils/format';
import PriceTag from '../../components/common/PriceTag';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import { FullPageSpinner } from '../../components/common/Spinner';

export default function WishlistPage() {
  const dispatch = useDispatch();
  const { items, status, updating } = useSelector(selectWishlist);
  const cartUpdating = useSelector(selectCartUpdating);
  const busy = updating || cartUpdating; // one request at a time keeps the lists consistent

  // Re-load on open: a saved product may have been deactivated or sold out since
  useEffect(() => {
    dispatch(fetchWishlist());
  }, [dispatch]);

  // toggleWishlist on a SAVED product = remove it
  const remove = async (product) => {
    try {
      await dispatch(toggleWishlist(product._id)).unwrap();
      toast.success('Removed from wishlist');
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Two server calls in a row: add to the cart FIRST, and only if that worked, remove from
  // the wishlist. If the cart refuses (e.g. already 10 in the cart), the product stays saved.
  const moveToCart = async (product) => {
    try {
      await dispatch(addToCart({ productId: product._id, quantity: 1 })).unwrap();
      await dispatch(toggleWishlist(product._id)).unwrap();
      toast.success('Moved to cart');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (status === 'loading' && items.length === 0) return <FullPageSpinner />;

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="Your wishlist is empty"
        message="Tap the heart on a product to save it for later."
        action={
          <Link to="/shop" className="link">
            Browse products
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <h2 className="mb-4">Wishlist ({items.length})</h2>
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3" aria-label="Saved products">
        {items.map((p) => {
          const outOfStock = p.stock <= 0;
          return (
            <Card asChild key={p._id} className="gap-0 overflow-hidden py-0">
              <li>
                <Link to={`/product/${p.slug}`}>
                  <img
                    src={thumb(p.images?.[0]?.url, 400)}
                    alt={p.name}
                    className="aspect-square w-full object-cover"
                  />
                </Link>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <Link
                    to={`/product/${p.slug}`}
                    className="line-clamp-2 text-sm font-semibold hover:text-primary"
                  >
                    {p.name}
                  </Link>
                  <PriceTag price={p.price} compareAtPrice={p.compareAtPrice} />
                  <div className="mt-auto flex gap-2">
                    <Button
                      className="flex-1 px-2"
                      disabled={outOfStock || busy}
                      onClick={() => moveToCart(p)}
                      aria-label={
                        outOfStock ? `${p.name} is out of stock` : `Move ${p.name} to cart`
                      }
                    >
                      <ShoppingCart size={16} aria-hidden="true" />
                      {outOfStock ? 'Out of stock' : 'Move to cart'}
                    </Button>
                    <Button
                      variant="secondary"
                      className="px-3"
                      disabled={busy}
                      onClick={() => remove(p)}
                      aria-label={`Remove ${p.name} from wishlist`}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </li>
            </Card>
          );
        })}
      </ul>
    </div>
  );
}
