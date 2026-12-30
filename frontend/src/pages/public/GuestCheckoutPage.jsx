import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'sonner';
import { Banknote, LockKeyhole } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { orderApi } from '../../api/shopApi';
import { clearGuestCart, selectCart } from '../../store/slices/cartSlice';
import { setSession } from '../../store/slices/authSlice';
import { formatPrice, thumb } from '../../utils/format';
import { guestCheckoutSchema } from '../../utils/validators';
import { PHONE_HINT, PROVINCES } from '../../utils/constants';
import Button from '../../components/common/Button';
import Input, { Select, Textarea } from '../../components/common/Input';

export default function GuestCheckoutPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const cart = useSelector(selectCart);
  const user = useSelector((state) => state.auth.user);
  const [placing, setPlacing] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(guestCheckoutSchema),
    defaultValues: {
      fullName: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      province: 'Punjab',
      postalCode: '',
      note: '',
    },
  });

  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  if (!orderPlaced && cart.items.length === 0) return <Navigate to="/cart" replace />;

  const placeOrder = async (values) => {
    setPlacing(true);
    try {
      const response = await orderApi.placeGuest({
        email: values.email,
        shippingAddress: {
          fullName: values.fullName,
          phone: values.phone,
          addressLine1: values.addressLine1,
          addressLine2: values.addressLine2 || undefined,
          city: values.city,
          province: values.province,
          postalCode: values.postalCode,
        },
        items: cart.items.map(({ product, quantity }) => ({
          productId: product._id,
          quantity,
        })),
        note: values.note || undefined,
      });
      const { order, account } = response.data;
      setOrderPlaced(true);
      dispatch(clearGuestCart());
      if (account) dispatch(setSession(account));
      toast.success('Order placed successfully');
      navigate(`/order-success/${order._id}`, {
        replace: true,
        state: { order, guestOrder: true, accountCreated: Boolean(account) },
      });
    } catch (error) {
      (error.errors || []).forEach(({ field, message }) => {
        if (field) {
          const formField = field.replace(/^shippingAddress\./, '');
          setError(formField, { type: 'server', message });
        }
      });
      toast.error(error.message);
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="container-page max-w-5xl py-8">
      <p className="mb-2 text-sm text-muted-foreground">
        <Link to="/cart" className="link">← Back to cart</Link>
      </p>
      <h1 className="mb-6">Checkout</h1>
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="p-5 sm:p-7">
          <form onSubmit={handleSubmit(placeOrder)} className="space-y-5" noValidate>
            <section className="space-y-4">
              <div>
                <h2 className="text-xl">Delivery details</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  No sign-in is needed to place your order.
                </p>
              </div>
              <Input
                label="Full name"
                autoComplete="name"
                error={errors.fullName?.message}
                {...register('fullName')}
              />
              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                error={errors.email?.message}
                {...register('email')}
              />
              <Input
                label="Phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="03001234567"
                hint={PHONE_HINT}
                error={errors.phone?.message}
                {...register('phone')}
              />
              <Input
                label="Address line 1"
                autoComplete="address-line1"
                placeholder="House 12, Street 4, Block B"
                error={errors.addressLine1?.message}
                {...register('addressLine1')}
              />
              <Input
                label="Address line 2 (optional)"
                autoComplete="address-line2"
                error={errors.addressLine2?.message}
                {...register('addressLine2')}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="City"
                  autoComplete="address-level2"
                  error={errors.city?.message}
                  {...register('city')}
                />
                <Select label="Province" error={errors.province?.message} {...register('province')}>
                  {PROVINCES.map((province) => <option key={province}>{province}</option>)}
                </Select>
              </div>
              <Input
                label="Postal code"
                inputMode="numeric"
                autoComplete="postal-code"
                placeholder="54000"
                error={errors.postalCode?.message}
                {...register('postalCode')}
              />
              <Textarea
                label="Delivery note (optional)"
                rows={3}
                error={errors.note?.message}
                {...register('note')}
              />
            </section>
            <section className="rounded-xl border bg-gray-50 p-4">
              <h2 className="flex items-center gap-2 text-base">
                <Banknote size={18} className="text-primary" aria-hidden="true" />
                Cash on delivery
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Pay in cash when your order arrives.
              </p>
            </section>
            <Button
              type="submit"
              loading={placing}
              disabled={cart.hasIssues || cart.itemCount === 0}
              className="w-full"
            >
              Place order · {formatPrice(cart.total)}
            </Button>
            <p className="flex items-center justify-center gap-1 text-center text-xs text-muted-foreground">
              <LockKeyhole size={13} aria-hidden="true" />
              Prices and stock are confirmed securely when you place the order.
            </p>
          </form>
        </Card>

        <Card className="gap-4 p-5 md:sticky md:top-24">
          <h2 className="text-xl">Order summary</h2>
          <ul className="divide-y">
            {cart.items.map((item) => (
              <li key={item.product._id} className="flex items-center gap-3 py-3">
                <img
                  src={thumb(item.product.image, 120)}
                  alt=""
                  className="size-12 rounded-lg object-cover"
                />
                <span className="min-w-0 flex-1 text-sm">
                  {item.product.name} × {item.quantity}
                </span>
                <span className="text-sm font-semibold">{formatPrice(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatPrice(cart.subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Shipping</span>
            <span>{cart.shipping ? formatPrice(cart.shipping) : 'Free'}</span>
          </div>
          <div className="flex justify-between border-t pt-3 font-bold">
            <span>Total</span>
            <span>{formatPrice(cart.total)}</span>
          </div>
          {cart.hasIssues && (
            <p role="alert" className="text-sm text-danger">
              An item is unavailable. Please remove it from your cart before ordering.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
