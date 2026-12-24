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

/** Marks lost or gained, to one decimal: averages don't deserve more. */
export const formatMarks = (n: number) => formatScore(Math.round(n * 10) / 10);

/** A signed change: 7.5 → "+7.5", -2 → "−2" */
export function formatChange(n: number): string {
  return n > 0 ? `+${formatScore(n)}` : formatScore(n);
}

/** 14 → "14 min", 95 → "1 h 35 min" */
export function formatMinutes(min: number): string {
  const total = Math.round(min);
  const h = Math.floor(total / 60);
  if (h === 0) return `${total} min`;
  return total % 60 ? `${h} h ${total % 60} min` : `${h} h`;
}

const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const shortDay = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });

/** Calendar days are read as local dates, so they never shift by a time zone. */
function local(date: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** "2026-12-23" → "23 Dec 2026" */
export const formatDay = (date: string) => day.format(local(date));

/** "2026-12-23" → "23 Dec" */
export const formatShortDay = (date: string) => shortDay.format(local(date));
