import { ExternalLink } from 'lucide-react';
import { fullMarks, minutesAllowed, sectionMarks } from '../engine/score';
import { OVERALL, type ExamConfig } from '../engine/types';
import { formatDay, formatScore } from '../lib/format';
import { Block } from './report/Block';

/** The paper at a glance, so students can check the app uses the right pattern. */
export function ExamFacts({ exam }: { exam: ExamConfig }) {
  const cell = 'py-3 pl-1.5 text-right sm:pl-3';
  return (
    <Block title={`The ${exam.name} paper`} note={exam.pattern && `Pattern of ${exam.pattern.id}. Took an older paper? Choose its year when you add the result.`}>
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-text-muted">
          <tr>
            <th scope="col" className="py-2 font-medium">Section</th>
            <th scope="col" className="py-2 pl-1.5 text-right font-medium sm:pl-3">Questions</th>
            <th scope="col" className="py-2 pl-1.5 text-right font-medium sm:pl-3">Marks</th>
            <th scope="col" className="py-2 pl-1.5 text-right font-medium sm:pl-3">Minutes</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border border-y border-border">
          {exam.sections.map((s) => (
            <tr key={s.id}>
              <th scope="row" className="py-3 font-normal">
                {s.name}
                {s.groups && <span className="block text-xs text-text-subtle">{s.groups.map((g) => `${g.count} of ${g.marks} mark${g.marks === 1 ? '' : 's'}`).join(', ')}</span>}
              </th>
              <td className={cell}>{s.questionCount}</td>
              <td className={cell}>{formatScore(sectionMarks(s))}</td>
              <td className={cell}>{s.durationMinutes}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="font-medium">
            <th scope="row" className="py-3 font-medium">Total</th>
            <td className={cell}>{exam.sections.reduce((n, s) => n + s.questionCount, 0)}</td>
            <td className={cell}>{formatScore(fullMarks(exam))}</td>
            <td className={cell}>{minutesAllowed(OVERALL, exam)}</td>
          </tr>
        </tfoot>
      </table>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-text-muted">
        {exam.rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      {exam.source && (
        <div className="flex flex-col items-start text-xs text-text-subtle">
          <p>
            Checked on {formatDay(exam.source.checked)} against the official notification.
            {exam.sections.some((s) => s.groups) && ' It gives section totals only. How many questions carry 2 marks follows last year’s paper.'}
          </p>
          <a href={exam.source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-touch items-center gap-1.5 text-text-muted underline underline-offset-4 hover:text-text">
            {exam.source.name}
            <ExternalLink size={12} aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      )}
    </Block>
  );
}
