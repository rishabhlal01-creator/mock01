import { useState } from 'react';
import { Check, TriangleAlert } from 'lucide-react';
import { checkMinimums } from '../../engine/insights';
import { markingOf, scoreOf, sectionMarks, withPattern } from '../../engine/score';
import type { CutoffTable, ExamConfig, Result } from '../../engine/types';
import { cn } from '../../lib/cn';
import { formatPercent, formatScore } from '../../lib/format';
import { NumberField, SelectField } from '../form/Fields';
import { Button } from '../ui/Button';
import { Block } from './Block';

const CLOSE = 3;

/** For exams where every section has its own cut-off: one weak section can fail a good total. */
export function SectionMinimums({ result, exam, minimums, onChange }: { result: Result; exam: ExamConfig; minimums: Record<string, number>; onChange: (sectionId: string, minimum: number | null) => void }) {
  const [typed, setTyped] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(minimums).map(([id, n]) => [id, String(n)])));
  const checks = checkMinimums(result, exam, minimums);
  const short = checks.filter((c) => c.margin < 0);
  // Clear, but one or two questions would undo it.
  const close = checks.filter((c) => c.margin >= 0 && c.margin < CLOSE);
  const rows = result.sections.map((s) => ({ s, config: exam.sections.find((x) => x.id === s.sectionId)! }));
  const share = ({ s, config }: (typeof rows)[number]) => scoreOf(s, markingOf(s.sectionId, withPattern(exam, result.pattern))).score / sectionMarks(config);
  const lowest = rows.reduce((a, b) => (share(b) < share(a) ? b : a));
  return (
    <Block title="Clear every section" note="You need a minimum in each section as well as in total. IBPS decides these after the exam, so set the least you want in each.">
      {checks.length === 0 && rows.length > 1 && (
        <p className="rounded-md bg-surface-subtle p-4 text-sm">
          {lowest.config.name} is most at risk: {formatPercent(share(lowest))} of its marks, your lowest.
        </p>
      )}
      {checks.length > 0 && (
        <p role="status" className={cn('flex items-start gap-3 rounded-md p-4 text-sm', short.length || close.length ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success')}>
          {short.length || close.length ? <TriangleAlert size={18} aria-hidden className="shrink-0" /> : <Check size={18} aria-hidden className="shrink-0" />}
          {short.length
            ? `Below your minimum in ${short.map((c) => `${c.name} (by ${formatScore(-c.margin)})`).join(' and ')}. A high total can't make up for that, so work here first.`
            : close.length
              ? `Above your minimum everywhere, but only just in ${close.map((c) => c.name).join(' and ')}. One or two questions could undo that.`
              : `You clear ${checks.length === 1 ? 'the minimum' : `all ${checks.length} minimums`} you've set.`}
        </p>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {exam.sections
          .filter((s) => result.sections.some((x) => x.sectionId === s.id))
          .map((s) => {
            const max = sectionMarks(s);
            const text = typed[s.id] ?? '';
            const n = text.trim() === '' ? null : Number(text);
            const valid = n === null || (n > 0 && n <= max);
            const check = checks.find((c) => c.sectionId === s.id);
            return (
              <li key={s.id}>
                <NumberField
                  label={`${s.shortName}, out of ${formatScore(max)}`}
                  value={text}
                  error={valid ? undefined : `Between 1 and ${formatScore(max)}`}
                  hint={check && `${check.margin < 0 ? 'Short by' : 'Clear by'} ${formatScore(Math.abs(check.margin))}`}
                  onChange={(v) => {
                    setTyped({ ...typed, [s.id]: v });
                    const next = v.trim() === '' ? null : Number(v);
                    if (next === null || (next > 0 && next <= max)) onChange(s.id, next);
                  }}
                />
              </li>
            );
          })}
      </ul>
    </Block>
  );
}

/** Last year's official cut-off for a state and category, and how far this result is from it. */
export function CutoffFinder({ table, examMax, share, normalised, onUse }: { table: CutoffTable; examMax: number; share: number; normalised: boolean; onUse: (target: number) => void }) {
  const [state, setState] = useState('');
  const [category, setCategory] = useState('');
  const found = state && category ? table.rows[state][table.categories.indexOf(category)] : undefined;
  const mine = Math.round(share * table.outOf * 100) / 100;
  const target = found ? Math.round((found / table.outOf) * examMax * 4) / 4 : 0;
  return (
    <div className="flex flex-col gap-4 rounded-md bg-surface-subtle p-4 sm:p-5">
      <h3 className="text-base font-medium">Compare with the {table.year} cut-off</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="State you applied for" value={state} onChange={setState}>
          <option value="">Choose</option>
          {Object.keys(table.rows).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </SelectField>
        <SelectField label="Category" value={category} onChange={setCategory}>
          <option value="">Choose</option>
          {table.categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </SelectField>
      </div>
      <div aria-live="polite" className="empty:hidden">
        {found && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 flex-1 basis-60 text-sm">
              Cut-off: <span className="font-semibold">{formatScore(found)}</span> out of {table.outOf}, normalised. You: <span className="font-semibold">{formatScore(mine)}</span> out of {table.outOf}, {normalised ? 'normalised' : 'raw'}.{' '}
              {normalised ? 'You are' : 'Very roughly, you are'} {formatScore(Math.abs(mine - found))} {mine < found ? 'below' : 'above'} it.
            </p>
            <Button onClick={() => onUse(target)}>Use as my target</Button>
          </div>
        )}
        {found === null && <p className="text-sm">Not available: IBPS shows “NA” for this group.</p>}
      </div>
      <div className="flex flex-col items-start text-xs text-text-subtle">
        <p>
          {!normalised && 'Raw mock marks and normalised cut-offs are different scales, so this is only a guide. '}Cut-offs change every year, so aim higher. Earlier years are not available: their official lists are no longer online.
        </p>
        <a href={table.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-touch items-center text-text-muted underline underline-offset-4 hover:text-text">
          {table.source}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </div>
  );
}
