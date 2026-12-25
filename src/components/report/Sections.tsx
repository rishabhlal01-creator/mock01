import { Link } from 'react-router';
import { timeAdvice, topicAreas } from '../../engine/insights';
import { countedSections, markingOf, marksOnly, scoreOf, sectionLabel, type Score } from '../../engine/score';
import type { ExamConfig, Result, SectionConfig, SectionResult } from '../../engine/types';
import { formatPercent, formatScore } from '../../lib/format';
import { Meter, OutcomeBar } from '../ui/Bars';
import { Block } from './Block';

const seconds = (s: Score) => (s.minutes && s.attempted ? `${Math.round((s.minutes * 60) / s.attempted)}s` : '–');

/** "15–25 in 2025, 20–25 in 2024": good attempts in recent papers, scaled to this test's length. */
function goodAttempts(config: SectionConfig | undefined, total: number): string | undefined {
  return config?.goodAttempts?.map((g) => `${Math.round((g.from / g.of) * total)}–${Math.round((g.to / g.of) * total)} in ${g.year}`).join(', ');
}

function adviceFor(s: SectionResult, exam: ExamConfig): string | null {
  const config = exam.sections.find((x) => x.id === s.sectionId);
  return config ? timeAdvice(s, config, exam) : null;
}

/** Every section side by side: outcomes, accuracy, attempts and pace. `exam` is in the result's own pattern. */
export function Sections({ result, exam }: { result: Result; exam: ExamConfig }) {
  const rows = result.sections.map((s) => ({ id: s.sectionId, ...sectionLabel(s.sectionId, exam), score: scoreOf(s, markingOf(s.sectionId, exam)), basis: s.basis, good: goodAttempts(exam.sections.find((x) => x.id === s.sectionId), s.total), advice: exam.guided ? adviceFor(s, exam) : null, percentile: s.percentile, config: exam.sections.find((x) => x.id === s.sectionId) }));
  const main = rows.filter((r) => !r.config?.separate);
  // Sections differ in difficulty, so percentiles compare them better than marks do.
  const level = (r: (typeof rows)[number]) => (main.every((x) => x.percentile !== undefined) ? r.percentile! : r.score.score / r.score.max);
  const best = main.sort((a, b) => level(b) - level(a));
  return (
    <Block
      title="Section by section"
      note={best.length > 1 && `${best[0].name} was your strongest. ${best.at(-1)!.name} has the most room to grow.`}
    >
      <ul className="flex flex-col divide-y divide-border">
        {rows.map(({ id, name, score, basis, good, advice, percentile, config }) => (
          <li key={id} className="flex flex-col gap-4 py-5 first:pt-0 last:pb-0">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-base font-medium">{name}</h3>
              <p className="shrink-0 text-lg">
                {formatScore(score.score)} <span className="text-sm text-text-subtle">/ {formatScore(score.max)}</span>
                {percentile !== undefined && <span className="block text-right text-sm text-text-muted">{formatScore(percentile)} percentile</span>}
              </p>
            </div>
            {basis === 'marks' ? (
              <Meter value={score.score / score.max} label={`${name}: share of marks`} className="h-3" />
            ) : (
              <>
                <OutcomeBar counts={score} />
                <dl className="grid grid-cols-3 gap-4 text-sm">
                  {[
                    ['Accuracy', score.attempted ? formatPercent(score.accuracy) : '–'],
                    ['Attempted', `${score.attempted} of ${score.total}`],
                    ['Per attempt', seconds(score)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs text-text-subtle">{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                {good && (
                  <p className="text-sm text-text-muted">
                    <span className="font-medium text-text">Good attempts:</span> {good}.
                  </p>
                )}
                {advice && (
                  <p className="text-sm text-text-muted">
                    <span className="font-medium text-text">Time:</span> {advice}
                  </p>
                )}
                {config?.separate && <Apart result={result} exam={exam} config={config} skipped={score.skipped} />}
              </>
            )}
          </li>
        ))}
      </ul>
      {exam.about && !marksOnly(result) && (
        <div className="flex flex-col items-start text-xs text-text-subtle">
          <p>Good attempts are what coaching sites reported, scaled to your number of questions. Not official.</p>
          <Link to="/about" className="inline-flex min-h-touch items-center text-text-muted underline underline-offset-4 hover:text-text">
            See the sources
          </Link>
        </div>
      )}
    </Block>
  );
}

/** What to know about a section that doesn't count towards the score. */
function Apart({ result, exam, config, skipped }: { result: Result; exam: ExamConfig; config: SectionConfig; skipped: number }) {
  const weak = topicAreas([result], exam, true).filter((a) => a.sectionId === config.id && a.lost > 0).slice(0, 3);
  return (
    <div className="flex flex-col gap-2 text-sm text-text-muted">
      <p>
        {config.separate}
        {skipped > 0 && config.marking.wrong === 0 && ` You left ${skipped} blank. A wrong answer costs nothing here, so answer every question.`}
      </p>
      {weak.length > 0 && (
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {weak.map((a) => (
            <li key={a.id}>
              <span className="font-medium text-text">{a.name}:</span> {a.topic!.learn}. {a.topic!.tip}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Marks earned for each minute spent: shows which section repays time best. */
export function Pace({ result, exam }: { result: Result; exam: ExamConfig }) {
  const rows = countedSections(result, exam)
    .filter((s) => s.minutes)
    .map((s) => ({ name: sectionLabel(s.sectionId, exam).name, rate: scoreOf(s, markingOf(s.sectionId, exam)).score / s.minutes!, minutes: s.minutes! }))
    .sort((a, b) => b.rate - a.rate);
  if (rows.length < 2) return null;
  const top = Math.max(...rows.map((r) => r.rate), 0.01);
  // Where a question is worth 1 mark, rates are small and need a second decimal.
  const digits = top < 0.5 ? 100 : 10;
  return (
    <Block title="Marks per minute" note={`${rows[0].name} gave you the most for your time. ${rows.at(-1)!.name} gave the least.`}>
      <ul className="flex flex-col gap-4">
        {rows.map((r) => (
          <li key={r.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[calc(var(--spacing)*64)_minmax(0,1fr)_calc(var(--spacing)*12)]">
            <span className="text-sm">
              {r.name}
              <span className="block text-xs text-text-subtle">{formatScore(r.minutes)} min</span>
            </span>
            <span className="text-right text-base max-sm:col-start-2 max-sm:row-start-1 sm:order-last">{formatScore(Math.round(r.rate * digits) / digits)}</span>
            <span aria-hidden className="h-3 rounded-full bg-surface-subtle max-sm:col-span-2">
              <span className="block h-full origin-left animate-grow rounded-full bg-accent-solid" style={{ width: `${(Math.max(0, r.rate) / top) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </Block>
  );
}
