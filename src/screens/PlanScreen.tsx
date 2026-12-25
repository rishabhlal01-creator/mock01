import { useState } from 'react';
import { Link } from 'react-router';
import { CalendarDays, RefreshCw, Settings2 } from 'lucide-react';
import { addDays, daysBetween } from '../engine/dates';
import { today } from '../engine/draft';
import { buildPlan, currentWeek, daysOf, findTopic, isShort, planProgress, priorities, STEPS, stepsOf, stepText, type DayTask, type PlanPrefs, type PlanWeek, type Step, type StudyPlan } from '../engine/plan';
import { OVERALL, type ExamConfig, type Result } from '../engine/types';
import { useExam } from '../hooks/useExam';
import { useResults } from '../hooks/useResults';
import { cn } from '../lib/cn';
import { formatDay, formatScore, formatShortDay } from '../lib/format';
import { Field, SelectField } from '../components/form/Fields';
import { Block } from '../components/report/Block';
import { AppShell, PageHeader } from '../components/ui/AppShell';
import { Meter } from '../components/ui/Bars';
import { Button, buttonClass } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/State';

const STEP_NAME: Record<Step, string> = { learn: 'Learn', practise: 'Practise', timed: 'Timed set', revise: 'Revise' };

export function PlanScreen() {
  const exam = useExam();
  // A fresh start for each exam, so a half-changed plan never carries over.
  return <PlanFor key={exam.id} exam={exam} />;
}

function PlanFor({ exam }: { exam: ExamConfig }) {
  const { state, reload, setPlan } = useResults();
  const [editing, setEditing] = useState(false);

  if (state.status === 'loading') {
    return (
      <AppShell>
        <Skeleton className="h-96" />
      </AppShell>
    );
  }
  if (state.status === 'error') {
    return (
      <AppShell>
        <ErrorState title="Couldn't open your plan" description="Your browser blocked access to saved data." action={<Button onClick={reload}>Try again</Button>} />
      </AppShell>
    );
  }
  const { results, plan } = state;
  const usable = results.filter((r) => !r.sections.some((s) => s.sectionId === OVERALL || s.basis === 'marks'));
  if (usable.length === 0) {
    return (
      <AppShell examSwitch>
        <PageHeader kicker="Your" title="Study plan" description={`For ${exam.name}`} />
        <Card>
          <EmptyState
            icon={<CalendarDays size={22} aria-hidden />}
            title={results.length ? 'Add section numbers first' : 'Add a result first'}
            description={
              results.length
                ? 'Totals or marks alone show how you did, not what to study. Add a result with right and wrong for each section, and topics if you have them.'
                : 'Your plan is built from your results: what is asked often, and where you lose marks.'
            }
            action={
              <Link to="/add" className={buttonClass('primary')}>
                Add a result
              </Link>
            }
          />
        </Card>
      </AppShell>
    );
  }
  const make = (prefs: PlanPrefs, previous: StudyPlan | null) => {
    setPlan(buildPlan(usable, exam, prefs, today(), Date.now(), previous));
    setEditing(false);
  };
  if (!plan || editing) {
    return (
      <AppShell width="narrow" examSwitch={!plan}>
        <PageHeader kicker={plan ? 'Change your' : 'Make your'} title="Study plan" description={`Built from your ${exam.name} results. You can change it at any time.`} />
        <Setup prefs={plan?.prefs} hasTopics={usable.some((r) => r.sections.some((s) => s.topics.length > 0))} onCancel={plan ? () => setEditing(false) : undefined} onDone={(p) => make(p, plan)} />
      </AppShell>
    );
  }
  return <Plan exam={exam} plan={plan} results={usable} onChange={setPlan} onEdit={() => setEditing(true)} onRefresh={() => make(plan.prefs, plan)} />;
}

function Setup({ prefs, hasTopics, onDone, onCancel }: { prefs?: PlanPrefs; hasTopics: boolean; onDone: (p: PlanPrefs) => void; onCancel?: () => void }) {
  const [date, setDate] = useState(prefs?.examDate ?? '');
  const [hours, setHours] = useState(String(prefs?.hoursPerDay ?? 2));
  const [days, setDays] = useState(String(prefs?.daysPerWeek ?? 6));
  const now = today();
  const error = date && date <= now ? 'Pick a day after today' : date && daysBetween(now, date) > 730 ? 'Pick a day within the next two years' : undefined;
  return (
    <Block title="Your time">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Exam date (optional)" type="date" min={addDays(now, 1)} value={date} error={error} hint="Leave blank for an 8-week plan" onChange={setDate} />
        <SelectField label="Hours a day" value={hours} onChange={setHours}>
          {[0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8].map((h) => (
            <option key={h} value={h}>
              {h === 0.5 ? '30 minutes' : `${h} hours`}
            </option>
          ))}
        </SelectField>
        <SelectField label="Days a week" value={days} onChange={setDays}>
          {[3, 4, 5, 6, 7].map((d) => (
            <option key={d} value={d}>
              {d} days
            </option>
          ))}
        </SelectField>
      </div>
      {!hasTopics && <p className="rounded-md bg-accent-subtle p-4 text-sm">Your results have no topics yet, so each topic is judged by its section's average. Add topics to a result for a sharper plan.</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" disabled={Boolean(error)} onClick={() => onDone({ examDate: date || null, hoursPerDay: Number(hours), daysPerWeek: Number(days) })}>
          {prefs ? 'Remake my plan' : 'Make my plan'}
        </Button>
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
      </div>
    </Block>
  );
}

function Plan({ exam, plan, results, onChange, onEdit, onRefresh }: { exam: ExamConfig; plan: StudyPlan; results: Result[]; onChange: (p: StudyPlan) => void; onEdit: () => void; onRefresh: () => void }) {
  const day = today();
  const now = currentWeek(plan, day);
  const newer = results.filter((r) => r.createdAt > plan.createdAt).length;
  const progress = planProgress(plan, exam);
  const daysLeft = plan.prefs.examDate ? daysBetween(day, plan.prefs.examDate) : null;
  const sectionBased = plan.priorities.some((p) => p.basis === 'section');
  const toggle = (topicId: string, step: Step) => {
    const done = plan.done[topicId] ?? [];
    const next = done.includes(step) ? done.filter((s) => s !== step) : [...done, step];
    onChange({ ...plan, done: { ...plan.done, [topicId]: STEPS.filter((s) => next.includes(s)) } });
  };
  const title = daysLeft === null ? `${plan.weeks.length}-week plan` : daysLeft > 0 ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} to go` : 'Exam day has passed';

  return (
    <AppShell examSwitch>
      <PageHeader
        kicker="Your study plan"
        title={title}
        description={[plan.prefs.examDate && `Exam on ${formatDay(plan.prefs.examDate)}`, `${formatScore(plan.prefs.hoursPerDay)} h a day, ${plan.prefs.daysPerWeek} days a week`].filter(Boolean).join(' · ')}
        actions={
          <Button icon={<Settings2 size={16} aria-hidden />} onClick={onEdit}>
            Change
          </Button>
        }
      />
      <div className="flex flex-col gap-6">
        {newer > 0 && (
          <Card className="flex flex-wrap items-center gap-4 p-5">
            <p className="min-w-0 flex-1 basis-60 text-sm">
              You've added {newer} result{newer === 1 ? '' : 's'} since this plan was made. Update it to put your latest weak spots first. Ticked steps are kept.
            </p>
            <Button variant="primary" icon={<RefreshCw size={16} aria-hidden />} onClick={onRefresh}>
              Update plan
            </Button>
          </Card>
        )}
        <Card className="flex flex-col gap-3 p-5 sm:p-6">
          <div className="flex justify-between gap-4 text-sm">
            <span>
              <span className="font-semibold">{progress.done}</span> of {progress.total} steps done
            </span>
            {plan.finished.length > 0 && <span className="text-text-muted">{plan.finished.length} topics finished earlier</span>}
          </div>
          <Meter value={progress.total ? progress.done / progress.total : 0} label="Plan progress" className="h-3" />
          <p className="text-xs text-text-subtle">
            Topics are ordered by marks at stake: how often a topic is asked, times what you've been losing on it.
            {sectionBased && ' Topics without numbers of their own use their section’s average.'}
          </p>
        </Card>

        <ol className="flex flex-col gap-4">
          {plan.weeks.map((w, i) => {
            const state = i < now ? 'past' : i === now ? 'now' : 'next';
            return (
              <li key={w.start}>
                {state === 'now' ? (
                  <Block title={`This week · ${formatShortDay(w.start)} to ${formatShortDay(lastDay(w, plan, exam))}`}>
                    <Week exam={exam} week={w} plan={plan} onToggle={toggle} />
                  </Block>
                ) : (
                  <details className={cn('group relative rounded-lg bg-surface shadow-e1 glass-edge', state === 'past' && 'opacity-80')} open={now < 0 && i === 0}>
                    <summary className="flex min-h-touch cursor-pointer list-none flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg p-5 sm:px-6">
                      <span className="text-base">
                        Week {i + 1} <span className="text-sm text-text-muted">· {formatShortDay(w.start)}</span>
                      </span>
                      <span className="text-sm text-text-muted">{summary(w, plan, exam)}</span>
                    </summary>
                    <div className="px-5 pb-5 sm:px-6">
                      <Week exam={exam} week={w} plan={plan} onToggle={toggle} />
                    </div>
                  </details>
                )}
              </li>
            );
          })}
        </ol>

        {plan.leftOut.length > 0 && (
          <Block title="Didn't fit" note="Not enough hours before the exam for these. More hours a day, or a later date, brings them in.">
            <p className="text-sm">{plan.leftOut.map((id) => findTopic(exam, id)?.topic.name).join(', ')}</p>
          </Block>
        )}
        {exam.sections
          .filter((s) => s.separate)
          .map((s) => (
            <p key={s.id} className="text-sm text-text-muted">
              {s.name} isn't in this plan. {s.separate}
            </p>
          ))}
        {priorities(results, exam).length === 0 && <p className="text-sm text-text-muted">Nothing is costing you marks in your recent results. Keep taking mocks.</p>}
      </div>
    </AppShell>
  );
}

/** In a guided exam, a week ends early when the exam is in it. */
function lastDay(w: PlanWeek, plan: StudyPlan, exam: ExamConfig): string {
  const end = addDays(w.start, 6);
  const eve = exam.guided && plan.prefs.examDate && addDays(plan.prefs.examDate, -1);
  return eve && eve < end && eve >= w.start ? eve : end;
}

function summary(w: PlanWeek, plan: StudyPlan, exam: ExamConfig): string {
  if (w.kind === 'final') return `Revision and ${w.mocks} full mock${w.mocks === 1 ? '' : 's'}`;
  const steps = stepsOf(plan, exam);
  const done = w.items.filter((x) => steps.every((s) => plan.done[x.topicId]?.includes(s))).length;
  const names = w.items.map((x) => findTopic(exam, x.topicId)?.topic.name).filter(Boolean);
  return done === w.items.length ? `All ${done} topics done` : `${names.slice(0, 2).join(', ')}${names.length > 2 ? ` +${names.length - 2}` : ''}`;
}

function Week({ exam, week, plan, onToggle }: { exam: ExamConfig; week: PlanWeek; plan: StudyPlan; onToggle: (topicId: string, step: Step) => void }) {
  const short = isShort(exam, plan.prefs, plan.start);
  return (
    <div className="flex flex-col gap-5">
      {short && <p className="rounded-md bg-accent-subtle p-4 text-sm">Only days to go, so this is revision, not a course: one timed set and one reread for the topics worth most to you. Don't start anything new.</p>}
      {exam.guided && <Days week={week} plan={plan} exam={exam} />}
      {week.items.map((x) => {
        const found = findTopic(exam, x.topicId);
        if (!found) return null;
        const done = plan.done[x.topicId] ?? [];
        return (
          <section key={x.topicId} className="flex flex-col gap-3 rounded-md bg-surface-subtle p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-medium">
                {found.topic.name} <span className="text-sm font-normal text-text-subtle">· {found.section.shortName}</span>
              </h3>
              <span className="text-sm text-text-muted">{x.hours} h this week</span>
            </div>
            <ul className="flex flex-col">
              {stepsOf(plan, exam).map((step) => (
                <li key={step}>
                  <label className="flex min-h-touch cursor-pointer items-start gap-3 py-2">
                    <input type="checkbox" className="mt-0.5 shrink-0" checked={done.includes(step)} onChange={() => onToggle(x.topicId, step)} />
                    <span className={cn('text-sm', done.includes(step) && 'text-text-muted line-through')}>
                      <span className="font-medium">{STEP_NAME[step]}:</span> {stepText(step, found.topic, found.section, short)}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <p className="text-xs text-text-subtle">Tip: {found.topic.tip}</p>
            {found.topic.mistake && <p className="text-xs text-text-subtle">Common mistake: {found.topic.mistake}</p>}
          </section>
        );
      })}
      {(week.mocks > 0 || week.reviseHours > 0) && (
        <ul className="flex flex-col gap-1 text-sm text-text-muted">
          {week.mocks > 0 && (
            <li>
              {week.mocks} full mock{week.mocks === 1 ? '' : 's'}: take {week.mocks === 1 ? 'it' : 'each'} in one sitting, then add the result here.
            </li>
          )}
          {week.reviseHours > 0 && <li>{week.reviseHours} h revising your notes of mistakes from earlier weeks.</li>}
        </ul>
      )}
    </div>
  );
}

const DAY_STEP: Record<Step, string> = { learn: 'learn', practise: 'practise', timed: 'timed set', revise: 'revise' };

/** What to do on each day of the week. */
function Days({ week, plan, exam }: { week: PlanWeek; plan: StudyPlan; exam: ExamConfig }) {
  const text = (t: DayTask) =>
    t.kind === 'mock'
      ? 'Full mock in one sitting, then go through it'
      : t.kind === 'revise'
        ? `${formatScore(t.hours)} h · Your notes of mistakes`
        : `${formatScore(t.hours)} h · ${findTopic(exam, t.topicId)?.topic.name}: ${t.steps.map((s) => DAY_STEP[s]).join(', ')}`;
  return (
    <ol className="divide-y divide-border border-y border-border text-sm">
      {daysOf(plan, week, exam).map((d) => (
        <li key={d.date} className="grid grid-cols-[calc(var(--spacing)*20)_minmax(0,1fr)] gap-3 py-3">
          <span className={cn('font-medium', d.date === today() && 'text-accent')}>{formatShortDay(d.date)}</span>
          <ul className="flex flex-col gap-1">
            {d.tasks.length === 0 ? <li className="text-text-muted">Rest, or catch up</li> : d.tasks.map((t, i) => <li key={i}>{text(t)}</li>)}
          </ul>
        </li>
      ))}
    </ol>
  );
}
