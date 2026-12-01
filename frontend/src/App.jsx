/**
 * src/App.jsx – the root component: start-up work + routes + toast messages.
 *
 * WHAT: 1) On start, if a token was saved, ask the server who it belongs to (GET /auth/me).
 *       2) Render the page that matches the URL (AppRoutes).
 *       3) Render <Toaster/>, the place where toast pop-ups appear.
 * WHY HERE? App is rendered once and stays for the whole visit, so "on start" work goes here.
 * WHERE: main.jsx → App → AppRoutes → layouts → pages
 */
import { Suspense, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Toaster } from '@/components/ui/sonner';
import AppRoutes from './routes/AppRoutes';
import { fetchMe, selectAuthStatus } from './store/slices/authSlice';
import { FullPageSpinner } from './components/common/Spinner';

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
