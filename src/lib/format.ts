/** 754000 → "12:34". Rounds up so the clock shows 0:00 only when time is truly up. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** 0.6667 → "67%" */
export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

/** 2.5 → "2.5", 3 → "3", -0.5 → "−0.5" (true minus sign) */
export function formatScore(n: number): string {
  const s = Number.isInteger(n) ? String(Math.abs(n)) : Math.abs(n).toFixed(1).replace(/\.0$/, '');
  return n < 0 ? `−${s}` : s;
}
