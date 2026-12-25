import { markFlow } from '../../engine/insights';
import { markingOf, oneMarking, type Score } from '../../engine/score';
import { OVERALL, type ExamConfig } from '../../engine/types';
import { cn } from '../../lib/cn';
import { formatChange, formatPercent, formatScore } from '../../lib/format';
import { Block } from './Block';

const FILL = { max: 'bg-surface-sunken', skipped: 'bg-border-strong', wrong: 'bg-danger', penalty: 'bg-danger', idle: 'bg-border-strong', score: 'bg-accent-solid' };

/** A waterfall from full marks down to the score. Each bar starts where the last one ended. */
export function MarkFlow({ score, exam }: { score: Score; exam: ExamConfig }) {
  const steps = markFlow(score);
  const one = oneMarking(exam);
  const usual = markingOf(OVERALL, exam);
  const low = Math.min(0, ...steps.map((s) => s.after));
  const at = (v: number) => ((v - low) / (score.max - low)) * 100;
  const note: Record<string, string> = {
    skipped: `${score.skipped} questions`,
    wrong: `${score.wrong} questions`,
    penalty: one ? `${formatScore(-one.wrong)} for each wrong answer` : (exam.penaltyNote ?? `${formatPercent(-usual.wrong / usual.correct)} of each question's marks`),
    idle: exam.skips ? `${formatScore(exam.skips.marks)} for each one after ${exam.skips.free}` : '',
  };
  return (
    <Block title="Where your marks went" note="Start at full marks and follow each loss down to your score.">
      <ol className="flex flex-col gap-4">
        {steps.map((s) => {
          const whole = s.key === 'max' || s.key === 'score';
          const from = whole ? Math.min(0, s.after) : s.after;
          const to = whole ? Math.max(0, s.after) : s.after - s.amount;
          return (
            <li key={s.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[calc(var(--spacing)*44)_minmax(0,1fr)_calc(var(--spacing)*16)]">
              <span className={cn('text-sm', whole && 'font-medium')}>
                {s.label}
                {note[s.key] && <span className="block text-xs text-text-subtle">{note[s.key]}</span>}
              </span>
              <span className={cn('text-right text-base max-sm:row-start-1 max-sm:col-start-2 sm:order-last', whole && 'font-semibold')}>
                {whole ? formatScore(s.after) : s.amount === 0 ? '0' : formatChange(Math.round(s.amount * 10) / 10)}
              </span>
              <span aria-hidden className="relative h-6 rounded-xs bg-surface-subtle max-sm:col-span-2">
                <span
                  className={cn('absolute inset-y-0 min-w-0.5 origin-left animate-grow rounded-xs', FILL[s.key])}
                  style={{ left: `${at(from)}%`, width: `${at(to) - at(from)}%` }}
                />
              </span>
            </li>
          );
        })}
      </ol>
    </Block>
  );
}
