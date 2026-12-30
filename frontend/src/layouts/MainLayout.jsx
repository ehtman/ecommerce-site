/**
 * src/layouts/MainLayout.jsx – the frame around every store (public + customer) page.
 *
 * WHAT: Navbar + verify-email banner on top, the current page in the middle, Footer below.
 * WHY:  A LAYOUT ROUTE: in AppRoutes, pages are nested inside <Route element={<MainLayout/>}>.
 *       React Router then draws MainLayout and puts the matching child page where <Outlet/>
 *       is. Navbar and Footer are written once and stay on screen while only the middle changes.
 * USED BY: routes/AppRoutes.jsx.
 */
import { Outlet } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import UnverifiedBanner from '../components/layout/UnverifiedBanner';
import CartDrawer from '../components/cart/CartDrawer';
import ScrollToTop from '../components/layout/ScrollToTop';

export default function MainLayout() {
  return (
    // flex-col + min-h-screen + flex-1 on <main> keeps the footer at the bottom on short pages
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Navbar />
      <UnverifiedBanner />
      <main className="flex-1">
        <Outlet /> {/* ← the current page is rendered here */}
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
}
