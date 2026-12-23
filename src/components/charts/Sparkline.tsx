import { formatPercent } from '../../lib/format';

const W = 200;
const H = 48;

/** A small line of one section's score over time, as a share of its marks. */
export function Sparkline({ values, label }: { values: number[]; label: string }) {
  const low = Math.min(0, ...values);
  const y = (v: number) => H - 6 - ((v - low) / (1 - low || 1)) * (H - 12);
  const x = (i: number) => (values.length === 1 ? W / 2 : 6 + (i * (W - 12)) / (values.length - 1));
  const text = values.length === 1 ? `${label}: ${formatPercent(values[0])}` : `${label}: ${formatPercent(values[0])} at first, ${formatPercent(values.at(-1)!)} most recently, over ${values.length} tests`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={text} className="h-12 w-full">
      <line x1="0" x2={W} y1={y(1)} y2={y(1)} className="stroke-border" strokeWidth="1" />
      <line x1="0" x2={W} y1={y(0)} y2={y(0)} className="stroke-border" strokeWidth="1" />
      {values.length > 1 && (
        <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" className="stroke-accent-solid" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {values.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r={i === values.length - 1 ? 4 : 2.5} className="fill-accent-solid stroke-solid" strokeWidth="2" />
      ))}
    </svg>
  );
}
