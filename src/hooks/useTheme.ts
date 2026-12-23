import { useCallback, useState } from 'react';

type Theme = 'light' | 'dark';

function current(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/** The page starts on the system theme (set in index.html); a toggle is remembered. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(current);
  const toggle = useCallback(() => {
    const next: Theme = current() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* storage may be blocked; the toggle still works for this visit */
    }
    setTheme(next);
  }, []);
  return { theme, toggle };
}
