import { ExternalLink } from 'lucide-react';
import { Navigate } from 'react-router';
import { fullMarks, minutesAllowed, sectionMarks } from '../engine/score';
import { OVERALL } from '../engine/types';
import { useExam } from '../hooks/useExam';
import { formatDay, formatScore } from '../lib/format';
import { Block } from '../components/report/Block';
import { AppShell, PageHeader } from '../components/ui/AppShell';

/** Everything the app says about an exam, with official facts kept apart from estimates. */
export function AboutScreen() {
  const exam = useExam();
  const { about } = exam;
  if (!about) return <Navigate to="/" replace />;
  const link = (key: string) => (
    <a key={key} href={about.sources[key].url} target="_blank" rel="noreferrer" className="inline-flex min-h-touch items-center gap-1.5 text-xs text-text-muted underline underline-offset-4 hover:text-text">
      {about.sources[key].name}
      <ExternalLink size={12} aria-hidden className="shrink-0" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
  const head = 'py-2 pl-1.5 text-right font-medium sm:pl-3';
  const cell = 'py-3 pl-1.5 text-right sm:pl-3';
  return (
    <AppShell examSwitch>
      <PageHeader kicker="About" title={exam.name} description={`Every link was last checked on ${formatDay(about.checked)}.`} />
      <div className="flex flex-col gap-6">
        <Block title="Official facts" note={exam.pattern && `From IBPS. Pattern of ${exam.pattern.id}. Took an older paper? Choose its year when you add the result.`}>
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-text-muted">
              <tr>
                <th scope="col" className="py-2 font-medium">Section</th>
                <th scope="col" className={head}>Questions</th>
                <th scope="col" className={head}>Marks</th>
                <th scope="col" className={head}>Minutes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border border-y border-border">
              {exam.sections.map((s) => (
                <tr key={s.id}>
                  <th scope="row" className="py-3 font-normal">{s.name}</th>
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
          <dl className="divide-y divide-border border-t border-border">
            {about.facts.map((f) => (
              <div key={f.label} className="grid gap-x-6 gap-y-1 py-3 text-sm sm:grid-cols-[calc(var(--spacing)*44)_minmax(0,1fr)]">
                <dt className="font-medium">{f.label}</dt>
                <dd>
                  <p>{f.text}</p>
                  {link(f.source)}
                </dd>
              </div>
            ))}
          </dl>
        </Block>

        <Block title="Estimates" note="Not official. Useful for planning, but don't treat them as rules.">
          <dl className="divide-y divide-border">
            {about.estimates.map((e) => (
              <div key={e.label} className="flex flex-col gap-1 py-4 text-sm first:pt-0 last:pb-0">
                <dt className="font-medium">{e.label}</dt>
                <dd>
                  <p>{e.text}</p>
                  <div className="flex flex-wrap gap-x-4">{e.sources.map(link)}</div>
                </dd>
              </div>
            ))}
          </dl>
        </Block>

        <Block title="Questions by topic" note="An estimate: the range seen in the 2023 to 2025 papers, out of 40 questions in each section.">
          <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
            {exam.sections.map((s) => (
              <section key={s.id}>
                <h3 className="pb-2 text-base font-medium">{s.name}</h3>
                <dl className="divide-y divide-border border-y border-border text-sm">
                  {s.topics.map((t) => (
                    <div key={t.id} className="flex justify-between gap-4 py-2">
                      <dt>{t.name}</dt>
                      <dd className="max-w-1/2 text-right text-text-muted">{t.asked}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
        </Block>

        <Block title="What we could not verify" note="Left out of the app, or marked as an estimate.">
          <ul className="flex list-disc flex-col gap-2 pl-5 text-sm">
            {about.unverified.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </Block>
      </div>
    </AppShell>
  );
}
