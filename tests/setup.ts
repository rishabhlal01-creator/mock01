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

// jsdom has <dialog> but not showModal() or close(); open and close it the simple way.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false;
  this.dispatchEvent(new Event('close'));
};
