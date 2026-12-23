import { useLayoutEffect } from 'react';
import { BrowserRouter, HashRouter, Link, Route, Routes, useLocation } from 'react-router';
import { AnalyticsScreen } from './screens/AnalyticsScreen';
import { HomeScreen } from './screens/HomeScreen';
import { InstructionsScreen } from './screens/InstructionsScreen';
import { ResultScreen } from './screens/ResultScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { TestScreen } from './screens/TestScreen';
import { AppShell } from './components/ui/AppShell';
import { buttonClass } from './components/ui/Button';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { EmptyState } from './components/ui/State';

/**
 * Normal builds use clean URLs (Cloudflare Pages serves index.html for every
 * path). `npm run build:preview` makes a build with relative asset paths and
 * hash URLs, for hosts that can only serve plain files from a sub-folder.
 */
const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter;

/** Opens each screen at the top. Filters only change the query, so they keep their place. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    // Braces matter: scrollTo returns a promise in newer browsers, and an
    // effect must not return anything but a cleanup function.
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <ErrorBoundary>
      <Router>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/exam/:examId" element={<InstructionsScreen />} />
          <Route path="/test/:attemptId" element={<TestScreen />} />
          <Route path="/result/:attemptId" element={<ResultScreen />} />
          <Route path="/review/:attemptId" element={<ReviewScreen />} />
          <Route path="/analytics/:examId" element={<AnalyticsScreen />} />
          <Route
            path="*"
            element={
              <AppShell>
                <EmptyState
                  title="Page not found"
                  action={
                    <Link to="/" className={buttonClass('secondary')}>
                      Go to home
                    </Link>
                  }
                />
              </AppShell>
            }
          />
        </Routes>
      </Router>
    </ErrorBoundary>
  );
}
