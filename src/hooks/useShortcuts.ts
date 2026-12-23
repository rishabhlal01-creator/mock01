import { useEffect, useRef } from 'react';

/**
 * Calls `handlers[key]` on keydown. Keys are matched on `event.key`,
 * lower-cased for letters. Ignored while typing in a field, when a
 * modifier is held, or while a dialog is open.
 */
export function useShortcuts(handlers: Record<string, () => void>, enabled = true) {
  const ref = useRef(handlers);
  ref.current = handlers;

  useEffect(() => {
    if (!enabled) return;
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      if (document.querySelector('dialog[open]')) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest('input:not([type=radio]), textarea, select, [contenteditable]')) return;
      // Let buttons and links handle Enter themselves; let radios handle arrows.
      if (e.key === 'Enter' && t?.closest('button, a')) return;
      if (e.key.startsWith('Arrow') && t?.matches('input[type=radio]')) return;

      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const fn = ref.current[key];
      if (fn) {
        e.preventDefault();
        fn();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}
