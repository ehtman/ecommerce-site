/**
 * src/pages/public/HomePage.jsx – the home page (/). A PLACEHOLDER in branch 11.
 *
 * WHAT: A hero banner, a call-to-action that depends on whether you're logged in, and a
 *       skeleton preview of the product grid.
 * WHY A PLACEHOLDER? Products and categories don't exist in the client yet. Branch 13
 *       (catalog) replaces the preview with featured and newest products from the API.
 * USED BY: routes/AppRoutes.jsx.
 */
import { Link } from 'react-router-dom';
import { cn } from 'cn';
import { buttonVariants } from '@/components/ui/button';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { ROLES } from '../../utils/constants';
import { CardSkeleton } from '../../components/common/Skeleton';

export default function HomePage() {
  const user = useSelector(selectCurrentUser);

  // Pick the main button for the current visitor (conditional rendering with plain JavaScript)
  let cta = { to: '/register', label: 'Create an account' };
  if (user) {
    cta =
      user.role === ROLES.ADMIN
        ? { to: '/admin', label: 'Open admin panel' }
        : { to: '/account/profile', label: 'Go to my account' };
  }

  return (
    <>
      {/* Hero: a big welcome banner (bg-linear-to-br = Tailwind v4 gradient) */}
      <section className="bg-linear-to-br from-blue-600 to-blue-800 text-white">
        <div className="container-page py-16 md:py-24">
          <p className="mb-3 text-sm font-semibold tracking-wide text-blue-100 uppercase">
            New season, new deals
          </p>
          <h1 className="max-w-2xl text-4xl font-bold md:text-5xl">
            {user ? `Welcome, ${user.name}!` : 'Everything you love, delivered to your door.'}
          </h1>
          <p className="mt-4 max-w-xl text-blue-100">
            Free shipping on orders over Rs 5,000. Pay with cash on delivery anywhere in Pakistan.
          </p>
          <Link
            to={cta.to}
            className={cn(
              buttonVariants({ size: 'lg' }),
              'mt-8 min-h-11 bg-white px-6 font-semibold text-primary hover:bg-blue-50',
            )}
          >
            {cta.label}
          </Link>
        </div>
      </section>

      {/* Preview of the product grid (branch 13 fills it with real products) */}
      <section className="container-page py-8 md:py-12">
        <div className="mb-5">
          <h2>Featured products</h2>
          <p className="mt-1 text-sm text-gray-500">
            The catalog arrives in branch 13. Until then, here is the shape of the grid.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {/* Array.from({ length: 4 }) makes [undefined × 4] so we can .map 4 skeletons */}
          {Array.from({ length: 4 }, (_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </section>
    </>
  );
}
