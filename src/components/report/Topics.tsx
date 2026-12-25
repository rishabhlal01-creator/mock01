import { useState } from 'react';
import { Minus, X } from 'lucide-react';
import { topicMap, type Area, type Quadrant } from '../../engine/insights';
import { markingOf, oneMarking } from '../../engine/score';
import { OVERALL, type ExamConfig } from '../../engine/types';
import { cn } from '../../lib/cn';
import { formatMarks, formatPercent, formatScore } from '../../lib/format';
import { Button } from '../ui/Button';
import { Block } from './Block';

const FIRST = 8;

/** What a wrong and a skipped answer cost, in words. */
function costNote(exam: ExamConfig): string {
  const m = oneMarking(exam);
  if (m) return `A wrong answer costs ${formatScore(m.correct - m.wrong)} marks: the ${formatScore(m.correct)} you missed and the ${formatScore(-m.wrong)} penalty. A skipped one costs ${formatScore(m.correct)}.`;
  const usual = markingOf(OVERALL, exam);
  if (usual.penaltyVaries) return `A wrong answer costs the ${formatScore(usual.correct)} marks you missed, plus the penalty: ${exam.penaltyNote}, shared evenly over your wrong answers in that section. A skipped one costs ${formatScore(usual.correct)}.`;
  return `A wrong answer costs the question's marks and a ${formatPercent(-usual.wrong / usual.correct)} penalty. A skipped one costs only its marks. Questions carry different marks, so these are averages for each section.`;
}

/** Marks lost in each topic, split into wrong and skipped. */
export function TopicLosses({ list, exam, title = 'Marks lost by topic' }: { list: Area[]; exam: ExamConfig; title?: string }) {
  const [all, setAll] = useState(false);
  const lossy = list.filter((a) => a.lost > 0);
  if (lossy.length === 0) return null;
  const top = lossy[0].lost;
  return (
    <Block title={title} note={costNote(exam)}>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-text-muted">
        <li className="flex items-center gap-2">
          <Dot className="bg-danger" Icon={X} /> Wrong
        </li>
        <li className="flex items-center gap-2">
          <Dot className="bg-border-strong" Icon={Minus} /> Skipped
        </li>
      </ul>
      <ol className="flex flex-col gap-4">
        {(all ? lossy : lossy.slice(0, FIRST)).map((a) => {
          const wrong = a.lostToWrong;
          return (
            <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[calc(var(--spacing)*64)_minmax(0,1fr)_calc(var(--spacing)*12)]">
              <span className="text-sm">
                {a.name}
                <span className="block text-xs text-text-subtle">
                  {[a.wrong && `${a.wrong} wrong`, a.skipped && `${a.skipped} skipped`].filter(Boolean).join(', ')}
                </span>
              </span>
              <span className="text-right text-base max-sm:col-start-2 max-sm:row-start-1 sm:order-last">−{formatMarks(a.lost)}</span>
              <span aria-hidden className="flex h-3 gap-0.5 max-sm:col-span-2">
                {wrong > 0 && <span className="origin-left animate-grow rounded-xs bg-danger" style={{ width: `${(wrong / top) * 100}%` }} />}
                {a.lost > wrong && <span className="origin-left animate-grow rounded-xs bg-border-strong" style={{ width: `${((a.lost - wrong) / top) * 100}%` }} />}
              </span>
            </li>
          );
        })}
      </ol>
      {lossy.length > FIRST && (
        <Button className="self-start" onClick={() => setAll(!all)} aria-expanded={all}>
          {all ? 'Show fewer' : `Show all ${lossy.length} topics`}
        </Button>
      )}
    </Block>
  );
}

function Dot({ className, Icon }: { className: string; Icon: typeof X }) {
  return (
    <span className={cn('flex size-4 items-center justify-center rounded-full text-on-status', className)}>
      <Icon size={10} strokeWidth={3.5} aria-hidden />
    </span>
  );
}

const BOXES: { key: Quadrant; title: string; note: string }[] = [
  { key: 'fix', title: 'Fix first', note: 'Often asked, and you missed 2 or more' },
  { key: 'keep', title: 'Keep sharp', note: 'Often asked, and you do well' },
  { key: 'later', title: 'Watch', note: 'Missed once, or rarely asked' },
  { key: 'fine', title: 'Fine for now', note: 'Rarely asked, and you do well' },
];

/** Topics sorted by weakness and frequency, so effort goes where marks are. */
export function TopicMap({ list }: { list: Area[] }) {
  const map = topicMap(list);
  if (Object.values(map).every((x) => x.length === 0)) return null;
  return (
    <Block
      title="Topic map"
      note="Doing well means 70% right or better. Often asked means about 2 or more questions in a paper. That is our estimate, not an official number."
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {BOXES.map(({ key, title, note }) => (
          <section key={key} className={cn('flex flex-col gap-4 rounded-md p-4', key === 'fix' ? 'bg-accent-subtle' : 'bg-surface-subtle')}>
            <div>
              <h3 className={cn('text-base font-medium', key === 'fix' && 'text-accent')}>
                {title} <span className="font-normal">({map[key].length})</span>
              </h3>
              <p className="text-xs text-text-muted">{note}</p>
            </div>
            {map[key].length === 0 ? (
              <p className="text-sm text-text-muted">Nothing here.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {map[key].map((a) => (
                  <li key={a.id} className="relative rounded-full bg-secondary px-3 py-1.5 text-xs glass-edge">
                    {a.name}{' '}
                    <span className="text-text-muted">
                      {a.right}/{a.total}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </Block>
  );
}
