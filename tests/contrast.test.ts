import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Reads the hex colour tokens for one theme block out of tokens.css. */
function theme(selector: string): Record<string, string> {
  const css = readFileSync('src/styles/tokens.css', 'utf8');
  const start = css.indexOf(selector);
  const block = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...block.matchAll(/--(c-[\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// [foreground, background, minimum ratio]. 4.5 for text, 3 for UI outlines and icons.
const PAIRS: [string, string, number][] = [
  ...['c-canvas', 'c-surface', 'c-surface-subtle'].flatMap((bg) => [
    ['c-text', bg, 4.5],
    ['c-text-muted', bg, 4.5],
    ['c-text-subtle', bg, 4.5],
    ['c-accent', bg, 4.5],
    ['c-border-strong', bg, 3],
  ] as [string, string, number][]),
  ['c-on-accent', 'c-accent-solid', 4.5],
  ['c-on-accent', 'c-accent-solid-hover', 4.5],
  ['c-accent', 'c-accent-subtle', 4.5],
  ['c-text', 'c-accent-subtle', 4.5],
  ['c-success', 'c-success-subtle', 4.5],
  ['c-danger', 'c-danger-subtle', 4.5],
  ['c-warning', 'c-warning-subtle', 4.5],
  ['c-success', 'c-surface', 4.5],
  ['c-danger', 'c-surface', 4.5],
  ['c-warning', 'c-surface', 4.5],
  ['c-accent-solid', 'c-surface', 3],
];

describe.each([
  ['light', ":root,\n[data-theme='light']"],
  ['dark', "[data-theme='dark']"],
])('%s theme meets WCAG AA', (_, selector) => {
  const t = theme(selector);
  it.each(PAIRS)('%s on %s ≥ %s', (fg, bg, min) => {
    expect(t[fg], fg).toBeDefined();
    expect(t[bg], bg).toBeDefined();
    expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(min);
  });
});
