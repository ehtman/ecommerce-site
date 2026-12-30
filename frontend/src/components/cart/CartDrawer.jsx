import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ShoppingBag } from 'lucide-react';
import { Button as UIButton } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { selectCart } from '../../store/slices/cartSlice';
import { selectCartDrawerOpen, setCartDrawerOpen } from '../../store/slices/uiSlice';
import { formatPrice, thumb } from '../../utils/format';

export default function CartDrawer() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const open = useSelector(selectCartDrawerOpen);
  const cart = useSelector(selectCart);
  const close = () => dispatch(setCartDrawerOpen(false));

  const goToCheckout = () => {
    close();
    navigate('/checkout');
  };

  return (
    <Sheet open={open} onOpenChange={(nextOpen) => dispatch(setCartDrawerOpen(nextOpen))}>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto p-0 sm:max-w-md"
        aria-label="Cart checkout"
      >
        <SheetHeader className="border-b px-5 py-5 pr-14">
          <SheetTitle className="flex items-center gap-2 text-xl">
            <ShoppingBag size={20} aria-hidden="true" />
            Your cart
            <span className="text-sm font-normal text-muted-foreground">
              ({cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'})
            </span>
          </SheetTitle>
          <SheetDescription>Review your items before continuing to checkout.</SheetDescription>
        </SheetHeader>
        <div className="flex-1 px-5">
          {cart.items.length > 0 ? (
            <ul className="divide-y" aria-label="Cart items">
              {cart.items.map((item) => (
                <li key={item.product._id} className="flex gap-3 py-4">
                  <Link to={`/product/${item.product.slug}`} onClick={close} className="shrink-0">
                    <img
                      src={thumb(item.product.image, 160)}
                      alt={item.product.name}
                      className="h-20 w-20 rounded-lg bg-gray-100 object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/product/${item.product.slug}`}
                      onClick={close}
                      className="line-clamp-2 font-medium hover:text-primary"
                    >
                      {item.product.name}
                    </Link>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Qty: {item.quantity} · {formatPrice(item.product.price)} each
                    </p>
                    {item.issue && (
                      <p role="alert" className="mt-1 flex items-center gap-1 text-sm text-danger">
                        <AlertTriangle size={14} aria-hidden="true" />
                        {item.issue}
                      </p>
                    )}
                  </div>
                  <p className="shrink-0 font-semibold">{formatPrice(item.lineTotal)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">Your cart is empty.</p>
          )}
        </div>
        {cart.items.length > 0 && (
          <SheetFooter className="border-t bg-white px-5 py-5">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatPrice(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Shipping</span>
              <span>{cart.shipping ? formatPrice(cart.shipping) : 'Free'}</span>
            </div>
            <div className="flex justify-between border-t pt-3 text-lg font-bold">
              <span>Total</span>
              <span>{formatPrice(cart.total)}</span>
            </div>
            {cart.hasIssues && (
              <p className="text-sm text-danger">Fix the items marked above before checkout.</p>
            )}
            <UIButton
              type="button"
              onClick={goToCheckout}
              disabled={cart.hasIssues || cart.itemCount === 0 || cart.updating}
              className="w-full"
            >
              Proceed to checkout
            </UIButton>
            <UIButton type="button" variant="outline" onClick={close} className="w-full">
              Continue shopping
            </UIButton>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
