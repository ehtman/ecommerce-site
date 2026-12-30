/**
 * src/pages/customer/CartPage.jsx – the shopping cart at /cart (logged-in customers only).
 *
 * WHAT: One row per cart line (image, name, price, quantity − / +, line total, Remove), an
 *       order summary (subtotal, shipping, total, free-shipping progress) and the
 *       "Proceed to checkout" button. Empty cart → a friendly empty state.
 * WHY:  The last stop before checkout: the customer checks what they are buying and fixes
 *       problems (sold-out items, too many of something) here.
 * WHERE: ProtectedRoute → MainLayout → THIS PAGE. Data: Redux `cart` (cartSlice), which
 *        holds the server's answer. Every change = a thunk → the server recalculates → we show
 *        its new numbers. This page does NO price maths of its own.
 * SEE: docs/modules/14-cart-wishlist.md and docs/concepts/14-async-thunks-server-truth.md
 */
import { useEffect, useState } from 'react';
import { Button as UIButton } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'sonner';
import { AlertTriangle, ShoppingCart, Trash2 } from 'lucide-react';
import {
  clearCart,
  clearGuestCart,
  fetchCart,
  removeGuestCartItem,
  removeCartItem,
  selectCart,
  updateGuestCartItem,
  updateCartItem,
} from '../../store/slices/cartSlice';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { formatPrice, thumb } from '../../utils/format';
import { MAX_CART_QTY } from '../../utils/constants';
import QuantitySelector from '../../components/common/QuantitySelector';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/common/Modal';
import { FullPageSpinner } from '../../components/common/Spinner';

/**
 * Runs a cart thunk and shows the server's error message if it fails.
 * `.unwrap()` turns the thunk's result back into a normal promise: it resolves with the
 * payload or THROWS the rejectWithValue error, so a plain try/catch works.
 */
const useCartAction = () => {
  const dispatch = useDispatch();
  return async (thunkAction) => {
    try {
      const result = dispatch(thunkAction);
      if (typeof result.unwrap === 'function') await result.unwrap();
      return true;
    } catch (err) {
      toast.error(err.message); // e.g. "Only 3 of Wireless Headphones left in stock"
      return false;
    }
  };
};

// One line of the cart. Its own component keeps CartPage short and readable.
function CartItem({ item, disabled, guest }) {
  const run = useCartAction();
  const { product, quantity } = item;
  // BR-04: never more than 10 of one product, and never more than the shop has.
  // Math.max(1, …) keeps the selector usable even if the stock data is odd.
  const max = Math.max(1, Math.min(MAX_CART_QTY, product.stock));
  // An inactive or sold-out product can only be removed, not changed
  const canChange = product.isActive && product.stock > 0;
  const link = `/product/${product.slug}`;

  // Tell the customer WHY "+" stopped working (a disabled button alone is confusing)
  let limitHint = '';
  if (canChange && quantity >= max) {
    limitHint =
      max === MAX_CART_QTY
        ? `Limit: ${MAX_CART_QTY} per product`
        : `Only ${product.stock} in stock`;
  }

  return (
    <li className="flex gap-3 py-4 sm:gap-4" data-testid="cart-item">
      <Link to={link} className="shrink-0">
        <img
          src={thumb(product.image, 160)}
          alt={product.name}
          className="h-20 w-20 rounded-lg object-cover sm:h-24 sm:w-24"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex justify-between gap-2">
          <Link to={link} className="line-clamp-2 font-medium hover:text-primary">
            {product.name}
          </Link>
          {/* lineTotal is the SERVER's price × quantity, never our own multiplication */}
          <p className="shrink-0 font-semibold">{formatPrice(item.lineTotal)}</p>
        </div>
        <p className="text-sm text-gray-500">{formatPrice(product.price)} each</p>
        {/* The server marks problems on a line, e.g. "Out of stock" or "Only 2 left in stock" */}
        {item.issue && (
          <p role="alert" className="flex items-center gap-1 text-sm font-medium text-danger">
            <AlertTriangle size={14} aria-hidden="true" /> {item.issue}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {canChange ? (
            <div className="flex items-center gap-3">
              <QuantitySelector
                value={quantity}
                max={max}
                disabled={disabled}
                // PUT /cart/items/:id with the NEW quantity; the server answers the whole cart
                onChange={(q) =>
                  run(
                    guest
                      ? updateGuestCartItem({ productId: product._id, quantity: q })
                      : updateCartItem({ productId: product._id, quantity: q }),
                  )
                }
              />
              {limitHint && <span className="text-xs text-gray-500">{limitHint}</span>}
            </div>
          ) : (
            <span /> // keeps "Remove" on the right
          )}
          <UIButton
            type="button"
            variant="ghost"
            disabled={disabled}
            onClick={() =>
              run(guest ? removeGuestCartItem(product._id) : removeCartItem(product._id))
            }
            aria-label={`Remove ${product.name}`}
            className="text-muted-foreground hover:text-danger"
          >
            <Trash2 aria-hidden="true" /> Remove
          </UIButton>
        </div>
      </div>
    </li>
  );
}

export default function CartPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const run = useCartAction();
  const cart = useSelector(selectCart);
  const user = useSelector(selectCurrentUser);
  const guest = !user;
  const [confirmClear, setConfirmClear] = useState(false);

  // Always re-load when the page opens: prices and stock may have changed since login
  useEffect(() => {
    if (!guest) dispatch(fetchCart());
  }, [dispatch, guest]);

  if (user?.role === 'admin') return <Navigate to="/admin" replace />;

  // First load (nothing to show yet) → spinner. A RE-load keeps the old cart on screen.
  if (cart.status === 'loading' && cart.items.length === 0) return <FullPageSpinner />;

  // The cart could not be loaded (server down…) → say so, with a way to try again
  if (cart.error && cart.items.length === 0) {
    return (
      <div className="container-page py-12">
        <EmptyState
          icon={AlertTriangle}
          title="Could not load your cart"
          message={cart.error}
          action={<Button onClick={() => dispatch(fetchCart())}>Try again</Button>}
        />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="container-page py-12">
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          message="Browse the shop and add something you like."
          action={
            <Link to="/shop" className="link">
              Continue shopping
            </Link>
          }
        />
      </div>
    );
  }

  // Free-shipping hint. This is NOT money we charge: it only compares two numbers the server
  // sent (its subtotal and its free-shipping minimum) to draw the progress bar.
  const remaining = cart.freeShippingMin - cart.subtotal;
  const progress = Math.min(100, Math.round((cart.subtotal / cart.freeShippingMin) * 100));

  return (
    <div className="container-page py-8">
      <h1 className="mb-6">Shopping cart</h1>
      {/* Phones: one column. lg (≥1024px): items left, a 360px summary on the right */}
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <Card className="gap-0 px-4 py-0 sm:px-6">
          <ul className="divide-y divide-gray-100" aria-label="Cart items">
            {cart.items.map((item) => (
              <CartItem
                key={item.product._id}
                item={item}
                disabled={cart.updating}
                guest={guest}
              />
            ))}
          </ul>
          <div className="flex justify-between border-t py-4">
            <Link to="/shop" className="link text-sm">
              ← Continue shopping
            </Link>
            <UIButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfirmClear(true)}
              disabled={cart.updating}
              className="text-muted-foreground hover:text-danger"
            >
              Clear cart
            </UIButton>
          </div>
        </Card>

        {/* Every number below is copied from the server's answer (see cartSlice) */}
        <Card asChild className="h-fit gap-3 p-5">
          <aside aria-label="Order summary">
            <h3>Order summary</h3>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">
                Subtotal ({cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'})
              </span>
              <span data-testid="cart-subtotal">{formatPrice(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Shipping</span>
              <span data-testid="cart-shipping">
                {cart.shipping ? formatPrice(cart.shipping) : 'Free'}
              </span>
            </div>
            <div>
              <div
                className="h-2 overflow-hidden rounded-full bg-gray-100"
                role="progressbar"
                aria-label="Free shipping progress"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full bg-success transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-gray-500">
                {remaining > 0
                  ? `Add ${formatPrice(remaining)} more for free shipping`
                  : 'You get free shipping!'}
              </p>
            </div>
            <div className="flex justify-between border-t pt-3 text-lg font-bold">
              <span>Total</span>
              <span data-testid="cart-total">{formatPrice(cart.total)}</span>
            </div>
            {cart.hasIssues && (
              <p className="text-sm text-danger">Fix the items marked in red before checkout.</p>
            )}
            <Button
              className="w-full"
              disabled={cart.hasIssues || cart.itemCount === 0 || cart.updating}
              // Branch 15: the 3-step CheckoutPage. The server re-checks stock and prices when
              // the order is placed, so the cart here is only a preview.
              onClick={() => navigate('/checkout')}
            >
              Proceed to checkout
            </Button>
          </aside>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear cart?"
        message="All items will be removed from your cart."
        confirmText="Clear cart"
        loading={cart.updating}
        onConfirm={async () => {
          await run(guest ? clearGuestCart() : clearCart());
          setConfirmClear(false);
        }}
      />
    </div>
  );
}
