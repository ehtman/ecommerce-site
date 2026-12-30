/**
 * src/components/layout/Footer.jsx – the bottom of every store page.
 *
 * WHAT: Shop name, short store promises and account links.
 * WHY:  A static component: no state, no props. Not every component needs data!
 * USED BY: layouts/MainLayout.jsx. Branch 13 adds category links from the store.
 */
import { Link } from 'react-router-dom';
import { Separator } from '@/components/ui/separator';
import { CUSTOMER_ACCOUNTS_ENABLED } from '../../config/features';

export default function Footer() {
  // A normal JavaScript expression inside JSX: { } switches from markup back to JavaScript
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-gray-200 bg-white">
      <div className="container-page grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xl font-bold text-primary">ShopEase</p>
          <p className="mt-2 text-sm text-gray-500">
            Quality products delivered across Pakistan. Pay with cash on delivery.
          </p>
        </div>
        <div>
          <h2 className="mb-3 text-sm tracking-wide text-gray-500 uppercase">Help</h2>
          <ul className="space-y-2 text-sm text-gray-700">
            <li>Shipping: Rs 250, free over Rs 5,000</li>
            <li>Cash on delivery available</li>
            <li>7-day easy returns</li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm tracking-wide text-gray-500 uppercase">ShopEase</h2>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/about" className="hover:text-primary">
                About us
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-primary">
                Contact us
              </Link>
            </li>
          </ul>
        </div>
        {CUSTOMER_ACCOUNTS_ENABLED && (
          <div>
            <h2 className="mb-3 text-sm tracking-wide text-gray-500 uppercase">Account</h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/account/profile" className="hover:text-primary">
                  My account
                </Link>
              </li>
              <li>
                <Link to="/forgot-password" className="hover:text-primary">
                  Forgot password
                </Link>
              </li>
            </ul>
          </div>
        )}
      </div>
      <Separator />
      <div className="py-4 text-center text-xs text-muted-foreground">
        © {year} ShopEase. A student MERN project.
      </div>
    </footer>
  );
}
