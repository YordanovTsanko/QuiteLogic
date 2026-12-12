import { Suspense, useEffect } from 'react';
import { Outlet } from 'react-router';
import { CookieConsent } from '@/components/layout/CookieConsent';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { BackToTop, ScrollToTop } from '@/components/layout/ScrollManager';
import { PageSpinner } from '@/components/ui/Spinner';
import { useRouteSeo } from '@/hooks/useRouteSeo';

/** Маркира края на hydration (ефектите вървят след commit на границата) — ползва се от E2E тестовете. */
function HydrationMark() {
  useEffect(() => {
    document.documentElement.dataset.hydrated = '1';
  }, []);
  return null;
}

export function PublicLayout() {
  useRouteSeo();
  return (
    <div className="relative flex min-h-dvh flex-col">
      <ScrollToTop />
      <Header />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <ErrorBoundary>
          <Suspense fallback={<PageSpinner />}>
            <Outlet />
            <HydrationMark />
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <BackToTop />
      <CookieConsent />
    </div>
  );
}
