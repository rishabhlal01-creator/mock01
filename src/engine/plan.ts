import { addDays, daysBetween } from './dates';
import { lostMarks } from './insights';
import { mainSections, minutesAllowed } from './score';
import { OVERALL, type ExamConfig, type Result, type Topic } from './types';

export const STEPS = ['learn', 'practise', 'timed', 'revise'] as const;
export type Step = (typeof STEPS)[number];

export interface PlanPrefs {
  /** null when the date isn't known yet. */
  examDate: string | null;
  hoursPerDay: number;
  daysPerWeek: number;
}

export interface Priority {
  topicId: string;
  sectionId: string;
  /** Marks a typical paper has at stake in this topic, at the current level. */
  stake: number;
  hours: number;
  /** "section" when the topic itself was never entered, so the section's average stands in. */
  basis: 'topic' | 'section';
}

export interface PlanItem {
  topicId: string;
  hours: number;
}

export interface PlanWeek {
  start: string;
  /** "final" weeks are for revision and full mocks. */
  kind: 'study' | 'final';
  items: PlanItem[];
  mocks: number;
  reviseHours: number;
}

export interface StudyPlan {
  examId: string;
  createdAt: number;
  start: string;
  prefs: PlanPrefs;
  /** Priorities as they were when the plan was made. */
  priorities: Priority[];
  weeks: PlanWeek[];
  /** Topics that didn't fit before the exam, most valuable first. */
  leftOut: string[];
  /** Steps ticked off, by topic. */
  done: Record<string, Step[]>;
  /** Topics finished in an earlier version of the plan. */
  finished: string[];
}

/* Planning rules. Judgement calls, kept together so they are easy to change. */
const RECENT = 5; // older tests say little about today
const STEADY = 2; // questions' worth of section average mixed in, so one lucky answer doesn't decide
const WORTH_IT = 1; // marks per paper below which a topic is left alone
const DEFAULT_WEEKS = 8;
const MAX_WEEKS = 26;
const TOPIC_HOURS_A_WEEK = 4; // spread a big topic over weeks; long single stretches don't stick
const LAST_DAYS = 10; // from here on, a guided exam's plan is revision only
const SITTING_HOURS = 2; // most on one topic in a day, and in all during those last days
const LEAST_SHARE = 0.4; // when time is short, topics shrink to this share of their full hours

/** Hours for one full mock: the paper itself, plus an hour to go through it. */
const mockHours = (exam: ExamConfig) => Math.max(1, Math.round(minutesAllowed(OVERALL, exam) / 60)) + 1;

/**
 * Ranks topics by the marks at stake in a typical paper: how often a topic is
 * asked, times what you lose per question. Weak but rare topics rank below
 * average ones that come up all the time.
 */
export function priorities(results: Result[], exam: ExamConfig): Priority[] {
  const recent = [...results].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  return mainSections(exam)
    .flatMap((section) => {
      const m = section.marking;
      const parts = recent.flatMap((r) => r.sections.filter((s) => s.sectionId === section.id && s.basis !== 'marks')).slice(0, RECENT);
      const total = parts.reduce((n, s) => n + s.total, 0);
      if (total === 0) return [];
      const missed = parts.reduce((n, s) => n + s.total - s.right, 0);
      const lost = parts.reduce((n, s) => n + lostMarks({ wrong: s.wrong, skipped: s.total - s.right - s.wrong }, m), 0);
      const average = { lost: lost / total, missed: missed / total };

      return section.topics.map((topic): Priority => {
        let seen = 0;
        let topicLost = 0;
        let topicMissed = 0;
        for (const s of parts) {
          if (s.topics.length === 0) continue;
          const t = s.topics.find((x) => x.topicId === topic.id);
          const allPlaced = s.topics.reduce((n, x) => n + x.right, 0) === s.right;
          if (allPlaced || t) {
            const misses = t ? t.wrong + t.skipped : 0;
            // When only mistakes were entered, assume the usual number of questions was asked.
            seen += allPlaced ? misses + (t?.right ?? 0) : Math.max(misses, topic.perPaper);
            topicMissed += misses;
            topicLost += t ? lostMarks(t, m) : 0;
            continue;
          }
          // Mistakes with no topic are shared among the section's topics that weren't named.
          const named = s.topics.reduce((n, x) => ({ lost: n.lost + lostMarks(x, m), missed: n.missed + x.wrong + x.skipped }), { lost: 0, missed: 0 });
          const unnamed = section.topics.filter((x) => !s.topics.some((y) => y.topicId === x.id)).reduce((n, x) => n + x.perPaper, 0);
          const share = topic.perPaper / Math.max(1, unnamed);
          seen += topic.perPaper;
          topicMissed += Math.max(0, s.total - s.right - named.missed) * share;
          topicLost += Math.max(0, lostMarks({ wrong: s.wrong, skipped: s.total - s.right - s.wrong }, m) - named.lost) * share;
        }
        const perQuestion = (topicLost + STEADY * average.lost) / (seen + STEADY);
        const missShare = (topicMissed + STEADY * average.missed) / (seen + STEADY);
        return {
          topicId: topic.id,
          sectionId: section.id,
          stake: topic.perPaper * perQuestion,
          hours: Math.min(10, Math.max(2, Math.round(1 + 5 * Math.sqrt(topic.perPaper) * missShare))),
          basis: seen > 0 ? 'topic' : 'section',
        };
      });
    })
    .filter((p) => p.stake >= WORTH_IT)
    .sort((a, b) => b.stake - a.stake || a.topicId.localeCompare(b.topicId));
}

/** The last days before a guided exam: revision of what is worth most, not a course. */
export const isShort = (exam: ExamConfig, prefs: PlanPrefs, start: string): boolean => Boolean(exam.guided && prefs.examDate && daysBetween(start, prefs.examDate) <= LAST_DAYS);

/** The steps a plan asks for: with days to go, there is only time to test and reread. */
export const stepsOf = (plan: StudyPlan, exam: ExamConfig): readonly Step[] => (isShort(exam, plan.prefs, plan.start) ? ['timed', 'revise'] : STEPS);

export function weeksUntil(start: string, examDate: string | null): number {
  if (!examDate) return DEFAULT_WEEKS;
  return Math.min(MAX_WEEKS, Math.max(1, Math.ceil(daysBetween(start, examDate) / 7)));
}

/** Spreads the topics over the weeks left, most valuable first, mixing sections within a week. */
export function buildPlan(
  results: Result[],
  exam: ExamConfig,
  prefs: PlanPrefs,
  start: string,
  now: number,
  previous?: StudyPlan | null,
): StudyPlan {
  const complete = (id: string) => (previous?.done[id]?.length ?? 0) === STEPS.length;
  // A finished topic returns only if results added since the last plan still show it as weak.
  const since = topicMisses(results.filter((r) => previous && r.createdAt > previous.createdAt));
  const stillWeak = (id: string) => (since.get(id) ?? 0) >= 2;
  const finishedBefore = new Set([...(previous?.finished ?? []), ...Object.keys(previous?.done ?? {}).filter(complete)]);
  const finished = [...finishedBefore].filter((id) => !stillWeak(id));

  const all = priorities(results, exam).filter((p) => !finished.includes(p.topicId));
  const count = weeksUntil(start, prefs.examDate);
  const finalWeeks = count < 2 ? 0 : count < 5 ? 1 : Math.min(4, Math.round(count * 0.2));
  const mock = mockHours(exam);
  const short = isShort(exam, prefs, start);
  // In a guided exam, the week of the exam has only the days before it.
  const daysIn = (i: number) => (exam.guided && prefs.examDate ? Math.min(prefs.daysPerWeek, Math.max(1, daysBetween(start, prefs.examDate) - 7 * i)) : prefs.daysPerWeek);
  const hoursIn = (i: number) => Math.max(1, Math.floor(prefs.hoursPerDay * daysIn(i)));

  const weeks = Array.from({ length: count }, (_, i): PlanWeek => {
    const base = { start: addDays(start, i * 7), items: [] };
    const perWeek = hoursIn(i);
    // The day before the exam is for revision, never for a mock.
    if (i >= count - finalWeeks) return { ...base, kind: 'final', ...(daysIn(i) === 1 ? { mocks: 0, reviseHours: perWeek } : finalMix(perWeek, mock)) };
    // A mock every week, or every second week when hours are few.
    const mocks = perWeek >= mock * 3 || (perWeek >= mock * 2 && i % 2 === 1) ? 1 : 0;
    return { ...base, kind: 'study', mocks, reviseHours: i > 0 && perWeek >= 6 ? Math.max(1, Math.round(perWeek * 0.15)) : 0 };
  });
  const free = (w: PlanWeek) => Math.max(1, hoursIn(weeks.indexOf(w)) - w.mocks * mock - w.reviseHours);

  // Short on time: a few good hours on more topics beat many hours on a few.
  const available = weeks.reduce((n, w) => n + (w.kind === 'study' ? free(w) : 0), 0);
  const needed = all.reduce((n, p) => n + p.hours, 0);
  const share = Math.min(1, Math.max(LEAST_SHARE, available / Math.max(1, needed)));
  const most = short ? SITTING_HOURS : Infinity;
  const queue = all.map((p) => ({ ...p, left: Math.min(most, Math.max(2, Math.round(p.hours * share))) }));

  for (const [i, week] of weeks.entries()) {
    if (week.kind === 'final') continue;
    if (queue.length === 0) {
      // Topics done early: steady practice until the final stretch.
      const perWeek = hoursIn(i);
      const mix = finalMix(perWeek, mock);
      const mocks = Math.min(2, mix.mocks);
      Object.assign(week, { kind: 'final', mocks, reviseHours: Math.max(1, perWeek - mocks * mock) });
      continue;
    }
    fillWeek(week, queue, free(week));
  }
  // Without an exam date, one closing week is enough.
  if (!prefs.examDate) weeks.splice(weeks.findIndex((w) => w.kind === 'final') + 1 || weeks.length);

  const placed = new Set(weeks.flatMap((w) => w.items.map((x) => x.topicId)));
  const done = Object.fromEntries(
    Object.entries(previous?.done ?? {}).filter(([id]) => placed.has(id) && !complete(id)),
  );
  return {
    examId: exam.id,
    createdAt: now,
    start,
    prefs,
    priorities: all,
    weeks,
    leftOut: all.filter((p) => !placed.has(p.topicId)).map((p) => p.topicId),
    done,
    finished,
  };
}

/** Revision and full mocks, for weeks with no new topics. */
function finalMix(perWeek: number, mock: number): Pick<PlanWeek, 'mocks' | 'reviseHours'> {
  const mocks = Math.max(1, Math.min(5, Math.round((perWeek * 0.4) / mock)));
  return { mocks, reviseHours: Math.max(1, perWeek - mocks * mock) };
}

/** Gives a week its topics: best first, a few hours each, no section taking over half if others are waiting. */
function fillWeek(week: PlanWeek, queue: (Priority & { left: number })[], hours: number) {
  const most = Math.max(2, Math.min(TOPIC_HOURS_A_WEEK, Math.ceil(hours / 3)));
  let free = hours;
  const inSection: Record<string, number> = {};
  // First pass keeps the mix; later passes only fill hours that would go unused.
  for (const rule of ['mix', 'any-section', 'any-length'] as const) {
    for (const q of queue) {
      if (free === 0) break;
      const item = week.items.find((x) => x.topicId === q.topicId);
      if (item && rule !== 'any-length') continue;
      const room = rule === 'mix' ? Math.ceil(hours / 2) - (inSection[q.sectionId] ?? 0) : free;
      let take = Math.min(q.left, free, room, rule === 'any-length' ? free : most);
      if (take <= 0) continue;
      if (q.left - take === 1 && free > take) take++; // don't leave a single hour for another week
      if (item) item.hours += take;
      else week.items.push({ topicId: q.topicId, hours: take });
      inSection[q.sectionId] = (inSection[q.sectionId] ?? 0) + take;
      q.left -= take;
      free -= take;
    }
  }
  for (let i = queue.length - 1; i >= 0; i--) if (queue[i].left <= 0) queue.splice(i, 1);
}

function topicMisses(results: Result[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const t of results.flatMap((r) => r.sections.flatMap((s) => s.topics))) {
    map.set(t.topicId, (map.get(t.topicId) ?? 0) + t.wrong + t.skipped);
  }
  return map;
}

export function findTopic(exam: ExamConfig, id: string): { topic: Topic; section: ExamConfig['sections'][number] } | null {
  for (const section of exam.sections) {
    const topic = section.topics.find((t) => t.id === id);
    if (topic) return { topic, section };
  }
  return null;
}

/** What to do for one step of one topic. */
export function stepText(step: Step, topic: Topic, section: ExamConfig['sections'][number], short = false): string {
  if (short && step === 'revise') return `Reread: ${topic.learn}.`;
  return topic[step] ?? (step === 'learn' ? topic.learn : section.method[step]);
}

export type DayTask = { kind: 'topic'; topicId: string; hours: number; steps: Step[] } | { kind: 'mock' } | { kind: 'revise'; hours: number };

/** Splits a week into days: topics first, mocks spread out but never on the day before the exam, revision last. */
export function daysOf(plan: StudyPlan, week: PlanWeek, exam: ExamConfig): { date: string; tasks: DayTask[] }[] {
  const left = plan.prefs.examDate ? daysBetween(week.start, plan.prefs.examDate) : Infinity;
  const count = Math.max(1, Math.min(plan.prefs.daysPerWeek, left));
  const days = Array.from({ length: count }, (_, i) => ({ date: addDays(week.start, i), free: plan.prefs.hoursPerDay, tasks: [] as DayTask[] }));
  const mockDays = left <= count && count > 1 ? count - 1 : count;
  for (let k = 0; k < week.mocks; k++) {
    const day = days[Math.max(0, Math.round(((k + 1) * mockDays) / week.mocks) - 1)];
    day.tasks.push({ kind: 'mock' });
    day.free -= mockHours(exam);
  }
  /** Fills free hours in order; what doesn't fit goes to the emptiest day. */
  const place = (hours: number, order: typeof days, add: (day: (typeof days)[number], hours: number) => void) => {
    for (const most of [SITTING_HOURS, Infinity]) {
      for (const day of order) {
        const take = Math.min(hours, day.free, most);
        if (take <= 0) continue;
        add(day, take);
        day.free -= take;
        hours -= take;
      }
    }
    if (hours > 0) {
      const day = order.reduce((a, b) => (b.free > a.free ? b : a));
      add(day, hours);
      day.free -= hours;
    }
  };
  if (week.reviseHours > 0) place(week.reviseHours, [...days].reverse(), (day, hours) => day.tasks.push({ kind: 'revise', hours }));
  for (const item of week.items) {
    const parts: Extract<DayTask, { kind: 'topic' }>[] = [];
    place(item.hours, days, (day, hours) => {
      const same = parts.find((p) => day.tasks.includes(p));
      if (same) same.hours += hours;
      else {
        const part: DayTask = { kind: 'topic', topicId: item.topicId, hours, steps: [] };
        parts.push(part);
        day.tasks.push(part);
      }
    });
    // Learn on the first day, test and revise on the last.
    const steps = stepsOf(plan, exam);
    if (parts.length === 1) parts[0].steps = [...steps];
    else parts.forEach((p, i) => (p.steps = i === 0 ? steps.slice(0, -2).length ? steps.slice(0, 2) : steps.slice(0, 1) : i === parts.length - 1 ? steps.slice(-2) : ['practise']));
  }
  return days.map(({ date, tasks }) => ({ date, tasks: tasks.sort((a, b) => 'trm'.indexOf(a.kind[0]) - 'trm'.indexOf(b.kind[0])) }));
}

/** Which week today falls in; -1 before the plan, and past the last index after it. */
export function currentWeek(plan: StudyPlan, day: string): number {
  return Math.floor(daysBetween(plan.start, day) / 7);
}

export function planProgress(plan: StudyPlan, exam: ExamConfig): { done: number; total: number } {
  const steps = stepsOf(plan, exam);
  const topics = new Set(plan.weeks.flatMap((w) => w.items.map((x) => x.topicId)));
  return {
    done: [...topics].reduce((n, id) => n + steps.filter((s) => plan.done[id]?.includes(s)).length, 0),
    total: topics.size * steps.length,
  };
}
