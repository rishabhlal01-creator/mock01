import { BrowserRouter, HashRouter, Link, Route, Routes } from 'react-router';
import { HomeScreen } from './screens/HomeScreen';
import { ResultScreen } from './screens/ResultScreen';
import { TestScreen } from './screens/TestScreen';
import { EmptyState } from './components/ui/State';

/**
 * Normal builds use clean URLs (Cloudflare Pages serves index.html for every
 * path). `npm run build:preview` makes a build with relative asset paths and
 * hash URLs, for hosts that can only serve plain files from a sub-folder.
 */
const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter;

export function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/test/:attemptId" element={<TestScreen />} />
        <Route path="/result/:attemptId" element={<ResultScreen />} />
        <Route
          path="*"
          element={
            <EmptyState
              title="Page not found"
              action={
                <Link to="/" className="text-sm font-medium text-accent hover:underline">
                  Go to home
                </Link>
              }
            />
          }
        />
      </Routes>
    </Router>
  );
}
