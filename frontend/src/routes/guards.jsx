/**
 * src/routes/guards.jsx – "route guards": who may OPEN which pages.
 *
 * WHAT: Three wrapper routes. Each one either renders <Outlet/> (= "go ahead, show the
 *       page inside me") or <Navigate/> (= "redirect somewhere else").
 *         ProtectedRoute → logged-in CUSTOMERS only (account pages)
 *         AdminRoute     → ADMINS only (/admin/*)
 *         GuestRoute     → logged-OUT visitors only (login/register: no point if logged in)
 * ⚠️ SECURITY: guards only improve the EXPERIENCE. Anyone can change JavaScript in their own
 *       browser and skip them. The REAL protection is on the server (`protect`/`authorize`),
 *       which checks the token on every request. A guard just avoids showing a page that
 *       would fail anyway.
 * WHY THE 'checking' STATE? On a page reload we have a saved token but don't know the user
 *       yet (App.jsx is asking GET /auth/me). Redirecting to /login during that moment would
 *       kick out a logged-in user. So we show a spinner until the answer arrives.
 * SEE: docs/concepts/04-routing-and-guards.md
 */
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FullPageSpinner } from '../components/common/Spinner';
import { selectAuthStatus, selectCurrentUser } from '../store/slices/authSlice';
import { ROLES } from '../utils/constants';
import { safeRedirect } from '../utils/redirect';

// Logged-in customers only
export function ProtectedRoute() {
  const user = useSelector(selectCurrentUser);
  const status = useSelector(selectAuthStatus);
  // useLocation() = the current URL. We remember it so login can bring the user BACK here.
  const location = useLocation();

  if (status === 'checking') return <FullPageSpinner />; // wait for fetchMe before deciding
  if (!user) {
    const back = encodeURIComponent(location.pathname + location.search);
    // `replace` swaps the history entry, so the browser Back button doesn't bounce back here
    return <Navigate to={`/login?redirect=${back}`} replace />;
  }
  if (user.role !== ROLES.CUSTOMER) return <Navigate to="/admin" replace />; // admins → their panel
  return <Outlet />;
}

// Admins only
export function AdminRoute() {
  const user = useSelector(selectCurrentUser);
  const status = useSelector(selectAuthStatus);

  if (status === 'checking') return <FullPageSpinner />;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role !== ROLES.ADMIN) return <Navigate to="/" replace />; // customers → the store
  return <Outlet />;
}

// Logged-out visitors only (login, register, admin login)
export function GuestRoute() {
  const user = useSelector(selectCurrentUser);
  const status = useSelector(selectAuthStatus);
  const location = useLocation();

  if (status === 'checking') return <FullPageSpinner />;
  if (user) {
    if (user.role === ROLES.ADMIN) return <Navigate to="/admin" replace />;
    if (location.pathname === '/admin/login') return <Outlet />;
    // A customer who opened /login?redirect=/account/profile goes there; otherwise home
    const redirect = new URLSearchParams(location.search).get('redirect');
    return <Navigate to={safeRedirect(redirect)} replace />;
  }
  return <Outlet />;
}
