/** 754000 → "12:34". Rounds up so the clock shows 0:00 only when time is truly up. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** 0.6667 → "67%" */
export function formatPercent(ratio: number): string {
  const n = Math.round(ratio * 100);
  return n < 0 ? `−${-n}%` : `${n}%`;
}

/** 2.5 → "2.5", 3 → "3", -0.5 → "−0.5" (true minus sign) */
export function formatScore(n: number): string {
  const s = String(Number(Math.abs(n).toFixed(2)));
  return n < 0 && s !== '0' ? `−${s}` : s;
}

/** 83000 → "1m 23s", 45000 → "45s", 0 → "0s" */
export function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m === 0) return `${s}s`;
  return s === 0 ? `${m}m` : `${m}m ${s}s`;
}

const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const shortDateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });

/** "23 Dec, 4:30 pm" */
export function formatDate(ts: number): string {
  return dateFmt.format(ts);
}

/** "23 Dec" */
export function formatShortDate(ts: number): string {
  return shortDateFmt.format(ts);
}
