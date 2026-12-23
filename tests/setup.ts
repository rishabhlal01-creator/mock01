import { configure } from '@testing-library/react';
import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';

// jsdom has no matchMedia; report "no match" for every query.
window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  addEventListener() {},
  removeEventListener() {},
})) as unknown as typeof window.matchMedia;

// Give screens time to appear on a busy machine. Passing tests don't wait longer.
configure({ asyncUtilTimeout: 5000 });
