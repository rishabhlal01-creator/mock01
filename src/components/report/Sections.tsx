import { markingOf, scoreOf, sectionLabel, type Score } from '../../engine/score';
import type { ExamConfig, Result } from '../../engine/types';
import { formatPercent, formatScore } from '../../lib/format';
import { OutcomeBar } from '../ui/Bars';
import { Block } from './Block';

const seconds = (s: Score) => (s.minutes && s.attempted ? `${Math.round((s.minutes * 60) / s.attempted)}s` : '–');

/** "11–25": what counted as a good number of attempts, scaled to this test's length. */
function goodAttempts(sectionId: string, total: number, exam: ExamConfig): string | null {
  const good = exam.sections.find((s) => s.id === sectionId)?.goodAttempts;
  return good ? `${Math.round((good.from / good.of) * total)}–${Math.round((good.to / good.of) * total)}` : null;
}

/** Every section side by side: outcomes, accuracy, attempts and pace. `exam` is in the result's own pattern. */
export function Sections({ result, exam }: { result: Result; exam: ExamConfig }) {
  const rows = result.sections.map((s) => ({ id: s.sectionId, ...sectionLabel(s.sectionId, exam), score: scoreOf(s, markingOf(s.sectionId, exam)), good: goodAttempts(s.sectionId, s.total, exam) }));
  const best = [...rows].sort((a, b) => b.score.score / b.score.max - a.score.score / a.score.max);
  return (
    <Block
      title="Section by section"
      note={rows.length > 1 && `${best[0].name} was your strongest. ${best.at(-1)!.name} has the most room to grow.`}
    >
      <ul className="flex flex-col divide-y divide-border">
        {rows.map(({ id, name, score, good }) => (
          <li key={id} className="flex flex-col gap-4 py-5 first:pt-0 last:pb-0">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-base font-medium">{name}</h3>
              <p className="shrink-0 text-lg">
                {formatScore(score.score)} <span className="text-sm text-text-subtle">/ {formatScore(score.max)}</span>
              </p>
            </div>
            <OutcomeBar counts={score} />
            <dl className="grid grid-cols-3 gap-4 text-sm">
              {[
                ['Accuracy', score.attempted ? formatPercent(score.accuracy) : '–'],
                ['Attempted', `${score.attempted} of ${score.total}`],
                ['Per attempt', seconds(score)],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-text-subtle">{label}</dt>
                  <dd>
                    {value}
                    {label === 'Attempted' && good && <span className="block text-xs text-text-subtle">{good} was good in 2025</span>}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      {exam.attemptsNote && <p className="text-xs text-text-subtle">{exam.attemptsNote}</p>}
    </Block>
  );
}

/** Marks earned for each minute spent: shows which section repays time best. */
export function Pace({ result, exam }: { result: Result; exam: ExamConfig }) {
  const rows = result.sections
    .filter((s) => s.minutes)
    .map((s) => ({ name: sectionLabel(s.sectionId, exam).name, rate: scoreOf(s, markingOf(s.sectionId, exam)).score / s.minutes!, minutes: s.minutes! }))
    .sort((a, b) => b.rate - a.rate);
  if (rows.length < 2) return null;
  const top = Math.max(...rows.map((r) => r.rate), 0.01);
  return (
    <Block title="Marks per minute" note={`${rows[0].name} gave you the most for your time. ${rows.at(-1)!.name} gave the least.`}>
      <ul className="flex flex-col gap-4">
        {rows.map((r) => (
          <li key={r.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[calc(var(--spacing)*64)_minmax(0,1fr)_calc(var(--spacing)*12)]">
            <span className="text-sm">
              {r.name}
              <span className="block text-xs text-text-subtle">{formatScore(r.minutes)} min</span>
            </span>
            <span className="text-right text-base max-sm:col-start-2 max-sm:row-start-1 sm:order-last">{formatScore(Math.round(r.rate * 10) / 10)}</span>
            <span aria-hidden className="h-3 rounded-full bg-surface-subtle max-sm:col-span-2">
              <span className="block h-full origin-left animate-grow rounded-full bg-accent-solid" style={{ width: `${(Math.max(0, r.rate) / top) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </Block>
  );
}
