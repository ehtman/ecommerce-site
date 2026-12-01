/**
 * src/App.jsx – the root component: start-up work + routes + toast messages.
 *
 * WHAT: 1) On start, if a token was saved, ask the server who it belongs to (GET /auth/me).
 *       2) As soon as we know a CUSTOMER is logged in, load their cart and wishlist (branch 14).
 *       3) Render the page that matches the URL (AppRoutes).
 *       4) Render <Toaster/>, the place where toast pop-ups appear.
 * WHY HERE? App is rendered once and stays for the whole visit, so "on start" work goes here.
 * WHERE: main.jsx → App → AppRoutes → layouts → pages
 */
import { Suspense, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Toaster } from '@/components/ui/sonner';
import AppRoutes from './routes/AppRoutes';
import { fetchMe, selectAuthStatus, selectCurrentUser } from './store/slices/authSlice';
import { fetchCart } from './store/slices/cartSlice';
import { fetchWishlist } from './store/slices/wishlistSlice';
import { FullPageSpinner } from './components/common/Spinner';
import { ROLES } from './utils/constants';

export default function App() {
  const dispatch = useDispatch();
  // 'checking' means: "we found a saved token but don't know the user yet" (see authSlice)
  const isChecking = useSelector(selectAuthStatus) === 'checking';

  // Runs after the first render, and again only if `isChecking` changes.
  // When fetchMe finishes, status leaves 'checking' and the effect does nothing more.
  // (In development, React StrictMode runs effects twice on purpose to reveal bugs, so you
  //  may see /auth/me twice in the Network tab. That does not happen in production.)
  useEffect(() => {
    if (isChecking) dispatch(fetchMe());
  }, [isChecking, dispatch]);

  // Branch 14: load the cart + wishlist when a customer logs in (or after a reload, once
  // fetchMe knows the user). We depend on the user's ID, not the whole user object, so
  // editing the profile does not reload the cart. Guests and admins have no cart (the server
  // answers 403 to admins), so nothing is loaded for them. On logout the slices reset
  // themselves (they listen to the `logout` action).
  const user = useSelector(selectCurrentUser);
  const customerId = user?.role === ROLES.CUSTOMER ? user._id : null;
  useEffect(() => {
    if (!customerId) return;
    dispatch(fetchCart());
    dispatch(fetchWishlist());
  }, [customerId, dispatch]);

  return (
    <>
      {/* Suspense: shows the spinner while a lazy page (admin) is being downloaded */}
      <Suspense fallback={<FullPageSpinner />}>
        <AppRoutes />
      </Suspense>
      <Toaster position="top-center" duration={3000} />
    </>
  );
}
