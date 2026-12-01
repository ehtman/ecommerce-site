/**
 * src/pages/public/NotFoundPage.jsx – the 404 page for any unknown URL.
 *
 * WHY: In a Single Page Application the SERVER (Vercel, `vite preview`) sends index.html for
 *      every URL (see vercel.json). So "page not found" must be decided by React Router:
 *      the `path="*"` route renders this page when nothing else matched.
 * USED BY: routes/AppRoutes.jsx (store and admin areas).
 */
import { Link } from 'react-router-dom';
import { cn } from 'cn';
import { buttonVariants } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <div className="container-page flex flex-col items-center py-24 text-center">
      <p className="text-6xl font-bold text-primary">404</p>
      <h1 className="mt-4 text-2xl">Page not found</h1>
      <p className="mt-2 text-gray-500">The page you are looking for does not exist.</p>
      <Link
        to="/"
        className={cn(
          buttonVariants({ size: 'lg' }),
          'mt-6 min-h-11 font-semibold hover:bg-primary-hover',
        )}
      >
        Go home
      </Link>
    </div>
  );
}
