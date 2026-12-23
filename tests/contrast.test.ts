import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Reads the hex colour tokens for one theme block out of tokens.css. */
function theme(selector: string): Record<string, string> {
  const css = readFileSync('src/styles/tokens.css', 'utf8');
  const start = css.indexOf(selector);
  const block = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...block.matchAll(/--(c-[\w-]+):\s*(#[0-9a-f]{6}(?:[0-9a-f]{2})?)\b/g)].map((m) => [m[1], m[2]]));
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

/** Paints `top` (which may have alpha) over an opaque `under`. */
function over(top: string, under: string): string {
  const a = top.length === 9 ? parseInt(top.slice(7), 16) / 255 : 1;
  const mix = [1, 3, 5].map((i) => {
    const v = parseInt(top.slice(i, i + 2), 16) * a + parseInt(under.slice(i, i + 2), 16) * (1 - a);
    return Math.round(v).toString(16).padStart(2, '0');
  });
  return `#${mix.join('')}`;
}

const TEXT = ['c-text', 'c-text-muted', 'c-text-subtle', 'c-accent', 'c-success', 'c-danger', 'c-warning'];

// Pairs whose background is opaque: [foreground, background, minimum ratio].
const PAIRS: [string, string, number][] = [
  ['c-on-accent', 'c-accent-solid', 4.5],
  ['c-on-primary', 'c-primary', 4.5],
  ['c-on-primary', 'c-primary-hover', 4.5],
  ['c-accent', 'c-accent-subtle', 4.5],
  ['c-text', 'c-accent-subtle', 4.5],
  ['c-text', 'c-success-subtle', 4.5],
  ['c-text', 'c-danger-subtle', 4.5],
  ['c-success', 'c-success-subtle', 4.5],
  ['c-danger', 'c-danger-subtle', 4.5],
  ['c-warning', 'c-warning-subtle', 4.5],
  ['c-on-status', 'c-success', 4.5],
  ['c-on-status', 'c-danger', 4.5],
  ['c-on-status', 'c-border-strong', 3],
  ['c-accent', 'c-solid', 4.5],
  ['c-text-muted', 'c-solid', 4.5],
];

describe.each([
  ['light', ":root,\n[data-theme='light']"],
  ['dark', "[data-theme='dark']"],
])('%s theme meets WCAG AA', (_, selector) => {
  const t = theme(selector);

  it.each(PAIRS)('%s on %s ≥ %s', (fg, bg, min) => {
    expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(min);
  });

  // Glass takes on what is behind it, so test each layer over every wash at full strength.
  describe.each([
    ['canvas', t['c-canvas']],
    ['beam', t['c-wash-1']],
    ['page bottom', t['c-wash-2']],
    ['glow', t['c-wash-3']],
    ['leaf shadow on canvas', over(t['c-leaf'], t['c-canvas'])],
    ['leaf shadow on page bottom', over(t['c-leaf'], t['c-wash-2'])],
  ])('over %s', (_name, under) => {
    const card = over(t['c-surface'], under);
    const layers: Record<string, string> = {
      backdrop: under,
      card,
      'well on backdrop': over(t['c-surface-subtle'], under),
      'well in card': over(t['c-surface-subtle'], card),
      'glass in well': over(t['c-surface'], over(t['c-surface-subtle'], card)),
      'secondary button in card': over(t['c-secondary'], card),
    };
    it.each(Object.keys(layers))('text is readable on: %s', (layer) => {
      for (const fg of layer.startsWith('well') || layer === 'backdrop' ? TEXT.slice(0, 4) : TEXT) {
        expect(contrast(t[fg], layers[layer]), `${fg} ${t[fg]} on ${layers[layer]}`).toBeGreaterThanOrEqual(4.5);
      }
    });
    it('outlines and fills stand out', () => {
      for (const bg of [under, card]) {
        expect(contrast(t['c-border-strong'], bg)).toBeGreaterThanOrEqual(3);
        expect(contrast(t['c-accent-solid'], bg)).toBeGreaterThanOrEqual(3);
      }
    });
  });

  it('text is readable on glass over artwork', () => {
    const pane = over(t['c-overlay-art'], t['c-art-extreme']);
    for (const fg of ['c-text', 'c-text-muted', 'c-accent']) expect(contrast(t[fg], pane), `${fg} on ${pane}`).toBeGreaterThanOrEqual(4.5);
  });

  // Anything can scroll under a floating bar, including solid buttons and dark text.
  it.each(['c-canvas', 'c-accent-solid', 'c-success', 'c-danger', 'c-text'])('floating glass over %s', (under) => {
    const bar = over(t['c-overlay'], t[under]);
    for (const fg of ['c-text', 'c-text-muted']) expect(contrast(t[fg], bar), `${fg} on ${bar}`).toBeGreaterThanOrEqual(4.5);
  });
});
