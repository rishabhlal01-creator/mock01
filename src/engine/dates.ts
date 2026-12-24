/** Calendar-day maths on "YYYY-MM-DD", done in UTC so clock changes never shift a day. */
const DAY = 86_400_000;

function toUtc(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(date: string, days: number): string {
  return new Date(toUtc(date) + days * DAY).toISOString().slice(0, 10);
}

/** Whole days from `a` to `b`; negative when `b` is earlier. */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUtc(b) - toUtc(a)) / DAY);
}

export const isDate = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toUtc(s)) && addDays(s, 0) === s;

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** The first real date written in a text, as people in India write it: 25 Oct 2026, Oct 25, 2026, 25/10/2026 or 2026-10-25. */
export function dateIn(text: string): string | undefined {
  const two = (n: string | number) => String(n).padStart(2, '0');
  for (const m of text.matchAll(/(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})|(\d{1,2})(?:st|nd|rd|th)?[\s-]+([a-z]{3})[a-z]*[\s,-]+(\d{4})|([a-z]{3})[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/gi)) {
    const [y, month, d] = m[1] ? [m[1], m[2], m[3]] : m[4] ? [m[6], m[5], m[4]] : m[7] ? [m[9], m[8], m[7]] : [m[12], m[10], m[11]];
    const date = `${y}-${two(/\d/.test(month) ? month : MONTHS.indexOf(month.toLowerCase()) + 1)}-${two(d)}`;
    if (isDate(date)) return date;
  }
  return undefined;
}
