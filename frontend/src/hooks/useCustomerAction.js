/**
 * src/hooks/useCustomerAction.js – "only customers may shop" check for buttons.
 *
 * WHAT: A custom hook that returns a function `requireCustomer()`:
 *         - guest  → sends them to /login?redirect=<this page> and returns false
 *         - admin  → shows a toast ("Admins cannot shop…") and returns false
 *         - customer → returns true (go ahead)
 * WHY:  Add-to-cart and the wishlist heart are visible to everyone, but the cart API only
 *       accepts customer tokens. Checking first gives a friendly next step instead of an error.
 *       After logging in, the redirect brings the guest back to the product they wanted.
 * USED BY: components/product/ProductCard.jsx, pages/public/ProductDetailPage.jsx.
 *
 * A CUSTOM HOOK is just a function whose name starts with "use" and that calls other hooks
 * (here useSelector, useNavigate, useLocation). It lets several components share logic.
 * (The reference app exports this from ProductCard.jsx; a separate file keeps Fast Refresh
 *  happy, because a .jsx file should only export components.)
 */
import { useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { toast } from 'sonner';
import { selectCurrentUser } from '../store/slices/authSlice';
import { ROLES } from '../utils/constants';

export default function useCustomerAction() {
  const user = useSelector(selectCurrentUser);
  const navigate = useNavigate();
  const location = useLocation();

  return () => {
    if (!user) {
      // encodeURIComponent: the current URL becomes ONE safe query value (/ and ? escaped)
      const back = encodeURIComponent(location.pathname + location.search);
      navigate(`/login?redirect=${back}`);
      return false;
    }
    if (user.role !== ROLES.CUSTOMER) {
      toast.error('Admins cannot shop. Log in with a customer account.');
      return false;
    }
    return true;
  };
}
