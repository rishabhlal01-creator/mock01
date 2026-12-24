import { useLayoutEffect } from 'react';
import { BrowserRouter, HashRouter, Link, Route, Routes, useLocation } from 'react-router';
import { AboutScreen } from './screens/AboutScreen';
import { AddScreen } from './screens/AddScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ManyScreen } from './screens/ManyScreen';
import { PlanScreen } from './screens/PlanScreen';
import { ProgressScreen } from './screens/ProgressScreen';
import { ReportScreen } from './screens/ReportScreen';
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
      <Router basename={import.meta.env.VITE_HASH_ROUTER ? undefined : import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/add" element={<AddScreen />} />
          <Route path="/add-many" element={<ManyScreen />} />
          <Route path="/edit/:id" element={<AddScreen />} />
          <Route path="/report/:id" element={<ReportScreen />} />
          <Route path="/plan" element={<PlanScreen />} />
          <Route path="/progress" element={<ProgressScreen />} />
          <Route path="/about" element={<AboutScreen />} />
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
