import { Star } from 'lucide-react';
import { Link } from 'react-router';
import { compare, insights } from '../../engine/progress';
import type { ExamConfig, Result } from '../../engine/types';
import { cn } from '../../lib/cn';
import { formatPercent, formatShortDay } from '../../lib/format';
import { OutcomeBar } from '../ui/Bars';
import { Block } from './Block';

/** What the mocks say together, in plain sentences. */
export function Insights({ results, exam }: { results: Result[]; exam: ExamConfig }) {
  const list = insights(results, exam);
  if (list.length === 0) return null;
  return (
    <Block title="What your mocks say together">
      <ul className="grid gap-x-10 gap-y-5 md:grid-cols-2">
        {list.map((x) => (
          <li key={x.title} className="flex flex-col gap-1">
            <h3 className="text-base font-medium">{x.title}</h3>
            <p className="text-sm text-text-muted">{x.detail}</p>
          </li>
        ))}
      </ul>
    </Block>
  );
}

/** Every mock side by side, newest first. The best in each column has a star. */
export function Compare({ results, exam }: { results: Result[]; exam: ExamConfig }) {
  const { columns, rows, average } = compare(results, exam);
  const best = columns.map((_, i) => Math.max(...rows.map((r) => r.values[i] ?? -Infinity)));
  const cell = 'px-3 py-3 text-right whitespace-nowrap';
  const name = 'sticky left-0 z-1 max-w-36 min-w-28 surface-opaque py-3 pr-3 text-left font-normal';
  return (
    <Block title="Your mocks side by side" note="Each number is a share of full marks, so different papers compare fairly. The star marks your best.">
      <p className="text-xs text-text-subtle sm:hidden">Swipe the table sideways to see attempts and every section.</p>
      <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Mocks side by side, scrolls sideways">
        <table className="w-full text-sm">
          <thead className="text-xs text-text-muted">
            <tr className="border-b border-border">
              <th scope="col" className={cn(name, 'font-medium')}>Mock</th>
              {columns.map((c) => (
                <th key={c} scope="col" className={cn(cell, 'font-medium')}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map(({ result, values, score }) => (
              <tr key={result.id}>
                <th scope="row" className={name}>
                  <Link to={`/report/${result.id}`} className="flex min-h-touch flex-col justify-center underline-offset-4 hover:underline">
                    <span className="truncate">{result.name}</span>
                    <span className="text-xs text-text-subtle">{formatShortDay(result.date)}</span>
                  </Link>
                  {score && <OutcomeBar counts={score} legend={false} />}
                </th>
                {values.map((v, i) => (
                  <td key={columns[i]} className={cn(cell, v === best[i] && rows.length > 1 && 'font-semibold')}>
                    {v !== null && v === best[i] && rows.length > 1 && (
                      <>
                        <Star size={12} className="mr-1 inline fill-current text-accent" aria-hidden />
                        <span className="sr-only">Best: </span>
                      </>
                    )}
                    {v === null ? '–' : formatPercent(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-border font-medium">
              <th scope="row" className={cn(name, 'font-medium')}>Average</th>
              {average.map((v, i) => (
                <td key={columns[i]} className={cell}>
                  {v === null ? '–' : formatPercent(v)}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-xs text-text-subtle">The bar under each name shows right, wrong and skipped questions, in that order.</p>
    </Block>
  );
}
