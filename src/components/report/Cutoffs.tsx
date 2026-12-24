import { useState } from 'react';
import { Check, TriangleAlert } from 'lucide-react';
import { checkMinimums } from '../../engine/insights';
import { sectionMarks } from '../../engine/score';
import type { CutoffTable, ExamConfig, Result } from '../../engine/types';
import { cn } from '../../lib/cn';
import { formatScore } from '../../lib/format';
import { NumberField, SelectField } from '../form/Fields';
import { Button } from '../ui/Button';
import { Block } from './Block';

/** For exams where every section has its own cut-off: one weak section can fail a good total. */
export function SectionMinimums({ result, exam, minimums, onChange }: { result: Result; exam: ExamConfig; minimums: Record<string, number>; onChange: (sectionId: string, minimum: number | null) => void }) {
  const [typed, setTyped] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(minimums).map(([id, n]) => [id, String(n)])));
  const checks = checkMinimums(result, exam, minimums);
  const short = checks.filter((c) => c.margin < 0);
  return (
    <Block title="Clear every section" note="You need a minimum in each section as well as in total. IBPS decides these after the exam, so set the least you want in each.">
      {checks.length > 0 && (
        <p role="status" className={cn('flex items-start gap-3 rounded-md p-4 text-sm', short.length ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success')}>
          {short.length ? <TriangleAlert size={18} aria-hidden className="shrink-0" /> : <Check size={18} aria-hidden className="shrink-0" />}
          {short.length
            ? `Below your minimum in ${short.map((c) => `${c.name} (by ${formatScore(-c.margin)})`).join(' and ')}. A high total can't make up for that, so work here first.`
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

/** Finds last year's official cut-off for a state and category, and offers it as the target. */
export function CutoffFinder({ table, examMax, onUse }: { table: CutoffTable; examMax: number; onUse: (target: number) => void }) {
  const [state, setState] = useState('');
  const [category, setCategory] = useState('');
  const found = state && category ? table.rows[state][table.categories.indexOf(category)] : undefined;
  const target = found ? Math.round((found / table.outOf) * examMax * 4) / 4 : 0;
  return (
    <div className="flex flex-col gap-4 rounded-md bg-surface-subtle p-4 sm:p-5">
      <h3 className="text-base font-medium">Find the {table.year} cut-off</h3>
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
            <p className="text-sm">
              Lowest score selected: <span className="font-semibold">{formatScore(found)}</span> out of {table.outOf}, which is <span className="font-semibold">{formatScore(target)}</span> out of {examMax}.
            </p>
            <Button onClick={() => onUse(target)}>Use as my target</Button>
          </div>
        )}
        {found === null && <p className="text-sm">There is no {table.year} cut-off for this group: no post, or nobody selected.</p>}
      </div>
      <p className="text-xs text-text-subtle">From the {table.source}. Cut-offs change every year with the paper and the vacancies, so aim higher than this.</p>
    </div>
  );
}
