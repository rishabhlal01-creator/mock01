import { attemptOrder } from '../../engine/insights';
import { countedSections } from '../../engine/score';
import type { ExamConfig, Result } from '../../engine/types';
import { Block } from './Block';

const GROUPS = [
  ['first', 'Start with'],
  ['then', 'Then'],
  ['last', 'Leave for last'],
] as const;

/** Which question sets to start with in each section, and which to leave. */
export function Order({ result, exam }: { result: Result; exam: ExamConfig }) {
  return (
    <Block title="What to attempt first" note="Where you answered 2 or more, your own accuracy decides: 75% goes early, under 50% goes last. Elsewhere it is our estimate: quick questions first, long sets last.">
      <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
        {countedSections(result, exam).map((s) => {
          const config = exam.sections.find((x) => x.id === s.sectionId)!;
          const order = attemptOrder(s, config);
          return (
            <section key={s.sectionId} className="flex flex-col gap-2">
              <h3 className="text-base font-medium">{config.name}</h3>
              <dl className="flex flex-col gap-2 text-sm">
                {GROUPS.filter(([key]) => order[key].length > 0).map(([key, label]) => (
                  <div key={key}>
                    <dt className="text-xs text-text-subtle">{label}</dt>
                    <dd>{order[key].map((t) => t.name).join('; ')}</dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
      </div>
    </Block>
  );
}
