import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { HomeScreen } from './screens/HomeScreen';
import { ResultScreen } from './screens/ResultScreen';
import { TestScreen } from './screens/TestScreen';
import { EmptyState } from './components/ui/State';

export function App() {
  return (
    <BrowserRouter>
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
    </BrowserRouter>
  );
}
