/**
 * src/routes/AppRoutes.jsx – the URL map of the whole client: which URL shows which page.
 *
 * WHAT: React Router compares the browser URL with these <Route path>s and renders the match.
 * HOW TO READ IT: routes are NESTED. A parent route without a `path` (a "layout route" or a
 *       guard) renders first and shows its matching child through <Outlet/>. For example
 *       /account/profile = MainLayout → ProtectedRoute → AccountLayout → ProfilePage.
 * WHERE: main.jsx (<BrowserRouter>) → App.jsx → THIS FILE → layouts → pages
 * SEE: docs/concepts/04-routing-and-guards.md and the routes table in
 *      docs/modules/11-foundation-auth.md
 */
import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useSelector } from 'react-redux';
import MainLayout from '../layouts/MainLayout';
import AccountLayout from '../layouts/AccountLayout';
import AdminLayout from '../layouts/AdminLayout';
import { AdminRoute, GuestRoute, ProtectedRoute } from './guards';

// Public pages
import HomePage from '../pages/public/HomePage';
import LoginPage from '../pages/public/LoginPage';
import RegisterPage from '../pages/public/RegisterPage';
import { ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from '../pages/public/EmailPages';
import NotFoundPage from '../pages/public/NotFoundPage';
import ShopPage from '../pages/public/ShopPage';
import ProductDetailPage from '../pages/public/ProductDetailPage';
import AboutPage from '../pages/public/AboutPage';
import ContactPage from '../pages/public/ContactPage';
import GuestCheckoutPage from '../pages/public/GuestCheckoutPage';

// Customer pages
import ProfilePage from '../pages/customer/ProfilePage';
import AddressesPage from '../pages/customer/AddressesPage';
import CartPage from '../pages/customer/CartPage'; // branch 14
import WishlistPage from '../pages/customer/WishlistPage'; // branch 14
// Checkout + orders (branch 15)
import CheckoutPage from '../pages/customer/CheckoutPage';
import OrderSuccessPage from '../pages/customer/OrderSuccessPage';
import OrdersPage from '../pages/customer/OrdersPage';
import OrderDetailPage from '../pages/customer/OrderDetailPage';
import { selectCurrentUser } from '../store/slices/authSlice';
import { CUSTOMER_ACCOUNTS_ENABLED } from '../config/features';

// Admin pages are LAZY-LOADED ("code splitting"): `lazy(() => import(...))` puts them in a
// separate JavaScript file that the browser downloads only when an admin page is opened.
// Customers never download admin code, so the store loads faster for them.
// A lazy component must be inside <Suspense> (App.jsx / AdminLayout), which shows a
// spinner while the file downloads.
const AdminLoginPage = lazy(() => import('../pages/admin/AdminLoginPage'));
// Branch 17: every admin page is its own lazy "chunk". Opening /admin/coupons downloads only
// the coupons code; recharts (big) is only downloaded with the Dashboard and Reports pages.
// See docs/concepts/18-code-splitting-lazy-loading.md
const DashboardPage = lazy(() => import('../pages/admin/DashboardPage'));
const ProductsPage = lazy(() => import('../pages/admin/ProductsPage'));
const ProductFormPage = lazy(() => import('../pages/admin/ProductFormPage'));
const CategoriesPage = lazy(() => import('../pages/admin/CategoriesPage'));
const InventoryPage = lazy(() => import('../pages/admin/InventoryPage'));
const AdminOrdersPage = lazy(() => import('../pages/admin/OrdersPage'));
const AdminOrderDetailPage = lazy(() => import('../pages/admin/OrderDetailPage'));
const CustomersPage = lazy(() => import('../pages/admin/CustomersPage'));
const CustomerDetailPage = lazy(() => import('../pages/admin/CustomerDetailPage'));
const ReviewsPage = lazy(() => import('../pages/admin/ReviewsPage'));
const CouponsPage = lazy(() => import('../pages/admin/CouponsPage'));
const ReportsPage = lazy(() => import('../pages/admin/ReportsPage'));

function CheckoutRoute() {
  const user = useSelector(selectCurrentUser);
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  if (!user || !user.isEmailVerified) return <GuestCheckoutPage />;
  return <CheckoutPage />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* ---------- The store: Navbar + Footer around every page ---------- */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        {/* Catalog (branch 13): open to everyone. Filters live in the query string (/shop?page=2),
            the product in a URL PARAMETER: ":slug" matches any text and useParams() reads it. */}
        <Route path="/shop" element={<ShopPage />} />
        <Route path="/product/:slug" element={<ProductDetailPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutRoute />} />
        <Route path="/order-success/:id" element={<OrderSuccessPage />} />
        {/* Links from emails land here; they work logged in or out */}
        {CUSTOMER_ACCOUNTS_ENABLED && (
          <>
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
          </>
        )}

        {CUSTOMER_ACCOUNTS_ENABLED && (
          <>
            {/* Only for visitors who are NOT logged in */}
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Only for logged-in customers */}
            <Route element={<ProtectedRoute />}>
              <Route path="/account" element={<AccountLayout />}>
                <Route index element={<Navigate to="profile" replace />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="addresses" element={<AddressesPage />} />
                <Route path="wishlist" element={<WishlistPage />} />
                <Route path="orders" element={<OrdersPage />} />
                <Route path="orders/:id" element={<OrderDetailPage />} />
              </Route>
            </Route>
          </>
        )}

        {/* path="*" matches anything not matched above → 404 page */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* ---------- Admin: its own full-screen login and layout ---------- */}
      <Route element={<GuestRoute />}>
        <Route path="/admin/login" element={<AdminLoginPage />} />
      </Route>

      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          {/* Relative paths: "products" here means /admin/products */}
          <Route path="products" element={<ProductsPage />} />
          <Route path="products/new" element={<ProductFormPage />} />
          <Route path="products/:id/edit" element={<ProductFormPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="orders/:id" element={<AdminOrderDetailPage />} />
          {CUSTOMER_ACCOUNTS_ENABLED && (
            <>
              <Route path="customers" element={<CustomersPage />} />
              <Route path="customers/:id" element={<CustomerDetailPage />} />
            </>
          )}
          <Route path="reviews" element={<ReviewsPage />} />
          <Route path="coupons" element={<CouponsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          {/* Unknown admin URLs → 404 inside the admin frame */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
