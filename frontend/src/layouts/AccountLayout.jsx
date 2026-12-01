/**
 * src/layouts/AccountLayout.jsx – the "My account" frame: tabs on the left, a page on the right.
 *
 * WHAT: A NESTED layout inside MainLayout, for every /account/* page.
 * WHY:  All account pages share the same tab menu. <NavLink> knows whether its URL is the
 *       current one (`isActive`), so the active tab is highlighted automatically.
 * USED BY: routes/AppRoutes.jsx (behind ProtectedRoute).
 * TABS: Profile and Addresses (branch 12). A tab is only added in the SAME branch as its
 *       route, so the menu never links to a 404: branch 15 adds Orders and branch 14
 *       Wishlist, each as ONE more line in TABS (between the lines shown in the comment).
 */
import { cn } from 'cn';
import { buttonVariants } from '@/components/ui/button';
import { NavLink, Outlet } from 'react-router-dom';
import { MapPin, User } from 'lucide-react';

// Data-driven menu: the JSX below loops over this list, so adding a tab = adding a line here
const TABS = [
  { to: '/account/profile', label: 'Profile', icon: User },
  { to: '/account/addresses', label: 'Addresses', icon: MapPin },
  // branch 15: { to: '/account/orders', label: 'Orders', icon: Package },
  // branch 14: { to: '/account/wishlist', label: 'Wishlist', icon: Heart },
];

export default function AccountLayout() {
  return (
    <div className="container-page py-8">
      <h1 className="mb-6">My account</h1>
      {/* Mobile: tabs in a row above the page. md: (≥768px): a 220px column on the left */}
      <div className="grid gap-6 md:grid-cols-[220px_1fr]">
        <nav aria-label="Account" className="flex gap-2 overflow-x-auto md:flex-col">
          {/* .map turns each tab object into a <NavLink>. `key` helps React track list items. */}
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  buttonVariants({ variant: 'ghost' }),
                  'h-auto shrink-0 justify-start rounded-lg px-4 py-2.5',
                  isActive
                    ? 'bg-primary text-white hover:bg-primary hover:text-white'
                    : 'bg-white text-muted-foreground',
                )
              }
            >
              <Icon size={18} aria-hidden="true" /> {label}
            </NavLink>
          ))}
        </nav>
        <section className="min-w-0">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
