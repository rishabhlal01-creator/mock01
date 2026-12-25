import { useState } from 'react';
import { Check, CircleHelp, ExternalLink, TriangleAlert } from 'lucide-react';
import { calls } from '../../engine/insights';
import { fullMarks, percentileFor, type Score } from '../../engine/score';
import type { ExamConfig, Result } from '../../engine/types';
import { cn } from '../../lib/cn';
import { formatScore } from '../../lib/format';
import { SelectField } from '../form/Fields';
import { Button } from '../ui/Button';
import { Block } from './Block';

const list = (names: string[]) => names.join(', ').replace(/, ([^,]*)$/, ' and $1');

/** Which institutes' percentiles this result reaches, for the student's own category. */
export function Calls({ result, exam }: { result: Result; exam: ExamConfig }) {
  const table = exam.calls!;
  const [category, setCategory] = useState('');
  const { list: rows, estimated } = calls(result, exam, category);
  return (
    <Block title={table.title} note={table.note}>
      <SelectField label="Your category" className="max-w-80" value={category} onChange={setCategory}>
        <option value="">Choose</option>
        {table.categories.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </SelectField>
      <div aria-live="polite" className="flex flex-col gap-4 empty:hidden">
        {category && (
          <>
            <ul className="divide-y divide-border border-y border-border">
              {rows.map((r) => {
                const [Icon, tone, verdict] = r.short.length ? [TriangleAlert, 'text-warning', 'Below'] : r.unknown.length ? [CircleHelp, 'text-text-muted', "Can't tell yet"] : [Check, 'text-success', 'Clears all'];
                return (
                  <li key={r.name} className="flex flex-col gap-1 py-3 text-sm">
                    <div className="flex items-center justify-between gap-4">
                      <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex min-h-touch items-center gap-1.5 font-medium underline-offset-4 hover:underline">
                        {r.name}
                        <ExternalLink size={12} aria-hidden className="shrink-0 text-text-subtle" />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                      <span className={cn('flex shrink-0 items-center gap-1.5', tone)}>
                        <Icon size={16} aria-hidden />
                        {verdict}
                      </span>
                    </div>
                    {r.short.length > 0 && (
                      <ul className="flex flex-col gap-0.5 text-text-muted">
                        {r.short.map((p) => (
                          <li key={p.name}>
                            {p.name}: {p.value === null ? `under ${p.under}` : formatScore(p.value)}, asks for {p.need}
                          </li>
                        ))}
                      </ul>
                    )}
                    {r.unknown.length > 0 && <p className="text-text-muted">Not known: your percentile in {list(r.unknown)}.</p>}
                  </li>
                );
              })}
            </ul>
            <p className="text-xs text-text-subtle">
              {estimated
                ? 'Percentiles you didn’t enter are estimated from your marks, using what coaching sites reported. Not official. '
                : ''}
              {result.kind === 'mock' && !(estimated && result.percentile === null) && 'A mock’s percentile compares you with the people who took that mock, not with everyone in the real exam. '}
              {rows.some((r) => r.unknown.length > 0) && 'To fill the gaps, edit this result and add your percentiles.'}
            </p>
          </>
        )}
      </div>
    </Block>
  );
}

/** Turns a percentile into a target in marks, and today's marks into a percentile. Both are estimates. */
export function PercentileFinder({ exam, score, raw, onUse }: { exam: ExamConfig; score: Score; raw: boolean; onUse: (target: number) => void }) {
  const { year, total } = exam.percentiles!;
  const [wanted, setWanted] = useState('');
  const row = total.find((p) => String(p.percentile) === wanted);
  const mine = percentileFor((score.score / score.max) * fullMarks(exam), total.map((p) => [p.percentile, p.marks]));
  const top = total.at(-1)!.percentile;
  return (
    <div className="flex flex-col gap-4 rounded-md bg-surface-subtle p-4 sm:p-5">
      <h3 className="text-base font-medium">Marks and percentiles in {year}</h3>
      {raw && (
        <p className="text-sm">
          Your score would have been {mine === null ? `below ${total[0].percentile} percentile` : <>about <span className="font-semibold">{formatScore(mine)}</span>{mine === top ? ' percentile or more' : ' percentile'}</>}.
        </p>
      )}
      <SelectField label="Percentile you want" className="max-w-60" value={wanted} onChange={setWanted}>
        <option value="">Choose</option>
        {total.map((p) => (
          <option key={p.percentile}>{p.percentile}</option>
        ))}
      </SelectField>
      <div aria-live="polite" className="empty:hidden">
        {row && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 flex-1 basis-60 text-sm">
              It took about <span className="font-semibold">{formatScore(row.marks)}</span> marks. Sites say {formatScore(row.low)} to {formatScore(row.high)}.
            </p>
            <Button onClick={() => onUse(row.marks)}>Use as my target</Button>
          </div>
        )}
      </div>
      <p className="text-xs text-text-subtle">An estimate from coaching sites, not official. It changes with every paper, so aim higher.</p>
    </div>
  );
}
