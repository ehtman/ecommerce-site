/**
 * src/layouts/AdminLayout.jsx – the admin panel frame: dark sidebar + top bar + page.
 *
 * WHAT: A separate look for /admin/* pages (no store Navbar/Footer).
 * WHY:  Admins work in a "back office". A different layout makes it obvious where you are.
 *       <Suspense> shows a spinner while a lazy-loaded admin page is still downloading.
 * USED BY: routes/AppRoutes.jsx (behind AdminRoute).
 * NAVIGATION (branch 17): the sidebar is DATA-DRIVEN. Each entry of LINKS becomes one
 *       <NavLink>; adding an admin page = adding one line here (and its route).
 *       NavLink gives the link of the current section the "active" look automatically.
 */
import { cn } from 'cn';
import { Button as UIButton } from '@/components/ui/button';
import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  BarChart3,
  Boxes,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Tags,
  TicketPercent,
  Users,
  X,
} from 'lucide-react';
import { logoutUser, selectCurrentUser } from '../store/slices/authSlice';
import { FullPageSpinner } from '../components/common/Spinner';
import { CUSTOMER_ACCOUNTS_ENABLED } from '../config/features';

// `end: true` → "/admin" is active ONLY on exactly /admin, not on /admin/products too
// Without `end`, /admin/products stays active on /admin/products/new and /admin/products/:id/edit
const LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  ...(CUSTOMER_ACCOUNTS_ENABLED
    ? [{ to: '/admin/customers', label: 'Customers', icon: Users }]
    : []),
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
  { to: '/admin/coupons', label: 'Coupons', icon: TicketPercent },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
];

export default function AdminLayout() {
  const [open, setOpen] = useState(false); // sidebar open on small screens?
  const user = useSelector(selectCurrentUser);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const logout = async () => {
    await dispatch(logoutUser());
    navigate('/admin/login');
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Dark backdrop behind the sidebar on small screens (lg:hidden = gone from 1024px up) */}
      {open && (
        // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />
      )}
      {/* Slides in from the left on phones; always visible (static) on large screens */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 p-4 text-slate-200 transition-transform lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="mb-6 flex items-center justify-between">
          <Link to="/admin" className="text-lg font-bold text-white">
            ShopEase Admin
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded p-1 lg:hidden"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>
        <nav aria-label="Admin" className="space-y-1">
          {LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive ? 'bg-primary text-white' : 'hover:bg-slate-800 hover:text-white',
                )
              }
            >
              <Icon size={18} aria-hidden="true" /> {label}
            </NavLink>
          ))}
        </nav>
        <Link to="/" className="mt-8 block px-3 text-xs text-slate-400 hover:text-white">
          ← View store
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center gap-3 border-b border-gray-200 bg-white px-4">
          <UIButton
            variant="ghost"
            size="icon"
            onClick={() => setOpen(true)}
            className="lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </UIButton>
          <span className="ml-auto text-sm text-muted-foreground">{user?.name}</span>
          <UIButton variant="ghost" onClick={logout} className="text-danger hover:text-danger">
            <LogOut aria-hidden="true" /> Logout
          </UIButton>
        </header>
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Suspense fallback={<FullPageSpinner />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
