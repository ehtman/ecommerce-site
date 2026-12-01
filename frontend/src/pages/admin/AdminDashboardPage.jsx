/**
 * src/pages/admin/AdminDashboardPage.jsx – the admin landing page (/admin). A PLACEHOLDER.
 *
 * WHAT: Greets the admin and explains what is coming.
 * WHY:  AdminRoute and AdminLayout need a page to show, so the admin login can be tested
 *       end-to-end today. Branch 17 replaces this with the real dashboard (KPIs + charts).
 * USED BY: routes/AppRoutes.jsx (behind AdminRoute, lazy-loaded).
 */
import { useSelector } from 'react-redux';
import { LayoutDashboard } from 'lucide-react';
import { selectCurrentUser } from '../../store/slices/authSlice';
import EmptyState from '../../components/common/EmptyState';

export default function AdminDashboardPage() {
  const user = useSelector(selectCurrentUser);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl">Dashboard</h1>
      <EmptyState
        icon={LayoutDashboard}
        title={`Hello, ${user?.name ?? 'admin'}`}
        message="Sales numbers, products, orders, customers and reports arrive in branch 17 (admin panel)."
      />
    </div>
  );
}
