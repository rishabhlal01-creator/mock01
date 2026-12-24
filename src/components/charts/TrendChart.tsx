import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TrendPoint } from '../../engine/insights';
import { formatPercent, formatScore, formatShortDay } from '../../lib/format';

/**
 * Score across tests as one line over a light fill. Colours come from the design tokens,
 * so the chart follows light and dark themes. `target` is a share of full marks (0–1).
 */
export function TrendChart({ points, target, show = 'percent' }: { points: TrendPoint[]; target?: number | null; show?: 'percent' | 'accuracy' | 'attempted' }) {
  const low = Math.min(0, ...points.map((p) => p[show] ?? 0));
  return (
    <div className="flex flex-col gap-4">
      <div className="h-60 w-full" role="img" aria-label={`${show === 'percent' ? 'Score' : show === 'accuracy' ? 'Accuracy' : 'Attempts'} trend over ${points.length} tests. Details in the table below.`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--c-border)" strokeWidth={1} />
            <XAxis
              dataKey="number"
              tickLine={false}
              axisLine={false}
              tickFormatter={(n: number) => formatShortDay(points[n - 1].date)}
              padding={{ left: 16, right: 16 }}
              minTickGap={24}
              tick={{ fill: 'var(--c-text-subtle)', fontSize: 12 }}
              tickMargin={8}
            />
            <YAxis
              domain={[Math.floor(low * 4) / 4, 1]}
              ticks={[...(low < 0 ? [Math.floor(low * 4) / 4] : []), 0, 0.25, 0.5, 0.75, 1]}
              tickFormatter={(v: number) => formatPercent(v)}
              tickLine={false}
              axisLine={false}
              width={44}
              tick={{ fill: 'var(--c-text-subtle)', fontSize: 12 }}
            />
            {target != null && show === 'percent' && (
              <ReferenceLine
                y={target}
                stroke="var(--c-text-muted)"
                strokeWidth={1.5}
                strokeDasharray="6 4"
                label={{ value: `Target ${formatPercent(target)}`, position: 'insideTopLeft', fill: 'var(--c-text-muted)', fontSize: 12 }}
              />
            )}
            <Tooltip
              cursor={{ stroke: 'var(--c-border-strong)', strokeWidth: 1 }}
              content={({ active, payload }) => {
                const p = active && payload?.[0]?.payload as TrendPoint | undefined;
                if (!p) return null;
                return (
                  <div className="rounded-md relative glass-float glass-edge px-4 py-3 text-xs shadow-e2">
                    <p className="mb-1 font-semibold text-text">
                      {p.name} · {formatShortDay(p.date)}
                    </p>
                    <p className="text-text-muted">
                      Score {formatScore(p.score)} / {p.max} ({formatPercent(p.percent)})
                    </p>
                    {p.accuracy !== null && <p className="text-text-muted">Accuracy {formatPercent(p.accuracy)}</p>}
                    {p.attempted !== null && <p className="text-text-muted">Attempted {formatPercent(p.attempted)}</p>}
                  </div>
                );
              }}
            />
            <Area
              fill="var(--c-accent-solid)"
              fillOpacity={0.1}
              type="linear"
              dataKey={show}
              stroke="var(--c-accent-solid)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={{ r: 4, fill: 'var(--c-accent-solid)', stroke: 'var(--c-solid)', strokeWidth: 2 }}
              activeDot={{ r: 6, fill: 'var(--c-accent-solid)', stroke: 'var(--c-solid)', strokeWidth: 2 }}
              isAnimationActive={!window.matchMedia('(prefers-reduced-motion: reduce)').matches}
              animationDuration={600}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <details className="group text-sm">
        <summary className="inline-flex min-h-touch cursor-pointer items-center rounded-full px-4 -ml-4 font-medium text-text-muted hover:text-text">
          Show as a table
        </summary>
        <table className="mt-2 w-full text-left text-sm">
          <thead className="text-xs text-text-muted">
            <tr>
              <th scope="col" className="py-2 font-medium">Test</th>
              <th scope="col" className="py-2 font-medium">Date</th>
              <th scope="col" className="py-2 text-right font-medium">Score</th>
              <th scope="col" className="py-2 text-right font-medium">Accuracy</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border border-t border-border">
            {points.map((p) => (
              <tr key={p.id}>
                <td className="py-2">#{p.number}</td>
                <td className="py-2">{formatShortDay(p.date)}</td>
                <td className="py-2 text-right">
                  {formatScore(p.score)} / {p.max}
                </td>
                <td className="py-2 text-right">{p.accuracy === null ? '–' : formatPercent(p.accuracy)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
