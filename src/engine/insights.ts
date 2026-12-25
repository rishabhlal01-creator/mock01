import { countedSections, fullMarks, idlePenalty, isNormalised, lossMarking, mainSections, markingOf, marksOnly, minutesAllowed, overall, percentileFor, scoreOf, sectionLabel, sectionMarks, withPattern, type Score } from './score';
import { OVERALL, type ExamConfig, type MarkingScheme, type Result, type SectionConfig, type SectionResult, type Topic } from './types';

/* ------------------------------- Diagnosis ------------------------------- */

export type Profile = 'careful' | 'rushed' | 'basics' | 'accuracy' | 'strong';

export interface Diagnosis {
  profile: Profile;
  title: string;
  /** What the numbers say, and what to do about it. */
  detail: string;
}

/** Cut points for the profiles. Chosen by judgement, kept here so they are easy to tune. */
const GOOD_ACCURACY = 0.85;
const LOW_ACCURACY = 0.7;

const pct = (n: number) => `${Math.round(n * 100)}%`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Names the main thing holding the score back: speed, accuracy or knowledge. */
export function diagnose(r: Result, exam: ExamConfig): Diagnosis {
  const s = overall(r, exam);
  const allowed = countedSections(r, exam).reduce((n, x) => n + minutesAllowed(x.sectionId, withPattern(exam, r.pattern)), 0);
  const marks = (n: number) => Math.round(n * 10) / 10;
  const spare = s.minutes === null ? 0 : Math.max(0, Math.round(allowed - s.minutes));
  const spareText = (spare >= 3 ? ` You also had about ${plural(spare, 'minute')} left.` : '') + (s.lost.idle > 0 ? ` Leaving more than ${exam.skips!.free} questions took away another ${marks(s.lost.idle)}.` : '');

  if (s.attempted === 0) {
    return { profile: 'basics', title: 'Nothing was attempted', detail: 'Add a test with some answers to see what to work on.' };
  }
  if (s.accuracy >= GOOD_ACCURACY && s.attemptRate >= exam.fullAttempt) {
    return {
      profile: 'strong',
      title: 'Strong all round. Now polish',
      detail: `You attempted ${pct(s.attemptRate)} and got ${pct(s.accuracy)} of those right. The remaining marks are in a few specific topics.`,
    };
  }
  if (s.accuracy >= GOOD_ACCURACY) {
    return {
      profile: 'careful',
      title: 'Accurate, but leaving marks behind',
      detail: `${pct(s.accuracy)} of what you attempted was right, but ${plural(s.skipped, 'question')} went unanswered.${spareText} Your answers are good. Work on speed, and on attempting more.`,
    };
  }
  if (s.accuracy < LOW_ACCURACY && s.attemptRate >= exam.fullAttempt) {
    return {
      profile: 'rushed',
      title: 'Attempting a lot, losing too many',
      detail: `You attempted ${pct(s.attemptRate)}, but only ${pct(s.accuracy)} was right. Wrong answers took away ${marks(s.lost.penalty)} marks. Slow down, and leave the ones you can't narrow down.`,
    };
  }
  if (s.accuracy < LOW_ACCURACY) {
    return {
      profile: 'basics',
      title: 'Build the basics first',
      detail: `You attempted ${pct(s.attemptRate)} and ${pct(s.accuracy)} of that was right. More mocks won't fix this yet. Learn a few high-value topics properly, then test again.${s.lost.idle > 0 ? spareText : ''}`,
    };
  }
  return {
    profile: 'accuracy',
    title: 'Close. Turn wrong answers into right ones',
    detail: `${plural(s.wrong, 'wrong answer')} cost you ${marks(s.lost.wrong + s.lost.penalty)} marks in all: the marks you missed plus the penalty.${spareText}`,
  };
}

/* ----------------------------- Where marks went ----------------------------- */

export interface LossStep {
  key: 'max' | 'skipped' | 'wrong' | 'penalty' | 'idle' | 'score';
  label: string;
  /** Signed change; the full value for max and score. */
  amount: number;
  /** Running total after this step. */
  after: number;
}

export function markFlow(s: Score): LossStep[] {
  const { skipped, wrong: missed, penalty, idle } = s.lost;
  return [
    { key: 'max', label: 'Full marks', amount: s.max, after: s.max },
    { key: 'skipped', label: 'Not attempted', amount: -skipped, after: s.max - skipped },
    { key: 'wrong', label: 'Wrong answers', amount: -missed, after: s.max - skipped - missed },
    { key: 'penalty', label: 'Penalty', amount: -penalty, after: s.score + idle },
    ...(idle > 0 ? [{ key: 'idle' as const, label: 'Too many left', amount: -idle, after: s.score }] : []),
    { key: 'score', label: 'Your score', amount: s.score, after: s.score },
  ];
}

/* --------------------------------- Topics --------------------------------- */

/** Anything marks can be won back in: a topic, or a whole section when topics are unknown. */
export interface Area {
  id: string;
  name: string;
  sectionId: string;
  sectionName: string;
  right: number;
  wrong: number;
  skipped: number;
  total: number;
  /** Marks lost here, penalty included. */
  lost: number;
  /** The part of `lost` that came from wrong answers. */
  lostToWrong: number;
  /** What a mistake here cost, per question. */
  marking: MarkingScheme;
  topic: Topic | null;
  /** False when the student entered only mistakes, so accuracy can't be known. */
  rightsKnown: boolean;
}

export function lostMarks(a: { wrong: number; skipped: number }, m: MarkingScheme): number {
  return a.wrong * (m.correct - m.wrong) + a.skipped * m.correct;
}

/** True once every right answer in the section has been given a topic. */
function rightsPlaced(s: SectionResult): boolean {
  return s.topics.reduce((n, t) => n + t.right, 0) === s.right;
}

const wrongMarks = (wrong: number, m: MarkingScheme) => lostMarks({ wrong, skipped: 0 }, m);

/** `exam` must already be in the result's own pattern here and in `unplaced`. */
function sectionArea(s: SectionResult, exam: ExamConfig): Area {
  const name = sectionLabel(s.sectionId, exam).name;
  const marking = lossMarking(s, markingOf(s.sectionId, exam));
  const skipped = s.total - s.right - s.wrong;
  return {
    id: s.sectionId,
    name,
    sectionId: s.sectionId,
    sectionName: name,
    right: s.right,
    wrong: s.wrong,
    skipped,
    total: s.total,
    lost: lostMarks({ wrong: s.wrong, skipped }, marking),
    lostToWrong: wrongMarks(s.wrong, marking),
    marking,
    topic: null,
    rightsKnown: true,
  };
}

/** Topics across one or more results, biggest loss first. Those of a section kept apart come only when asked for. */
export function topicAreas(results: Result[], exam: ExamConfig, separate = false): Area[] {
  const map = new Map<string, Area>();
  for (const r of results) {
    const e = withPattern(exam, r.pattern);
    for (const s of r.sections) {
      const section = e.sections.find((x) => x.id === s.sectionId);
      if (!section || Boolean(section.separate) !== separate) continue;
      const known = rightsPlaced(s);
      const cost = lossMarking(s, section.marking);
      for (const t of s.topics) {
        const topic = section.topics.find((x) => x.id === t.topicId);
        if (!topic) continue;
        const a = map.get(topic.id) ?? {
          id: topic.id,
          name: topic.name,
          sectionId: section.id,
          sectionName: section.name,
          right: 0,
          wrong: 0,
          skipped: 0,
          total: 0,
          lost: 0,
          lostToWrong: 0,
          marking: cost,
          topic,
          rightsKnown: true,
        };
        a.right += t.right;
        a.wrong += t.wrong;
        a.skipped += t.skipped;
        a.total += t.right + t.wrong + t.skipped;
        a.lost += lostMarks(t, cost);
        a.lostToWrong += wrongMarks(t.wrong, cost);
        a.rightsKnown &&= known;
        map.set(topic.id, a);
      }
    }
  }
  return [...map.values()].filter((a) => a.total > 0).sort(byLoss);
}

const byLoss = (a: Area, b: Area) =>
  b.lost - a.lost || (b.topic?.perPaper ?? 0) - (a.topic?.perPaper ?? 0) || a.name.localeCompare(b.name);

/** Mistakes in a section that were not given a topic. */
function unplaced(s: SectionResult, exam: ExamConfig): Area {
  const sum = (k: 'wrong' | 'skipped') => s.topics.reduce((n, t) => n + t[k], 0);
  const wrong = s.wrong - sum('wrong');
  const skipped = s.total - s.right - s.wrong - sum('skipped');
  const whole = sectionArea(s, exam);
  return {
    ...whole,
    name: `${sectionLabel(s.sectionId, exam).shortName}, topic not given`,
    right: 0,
    wrong,
    skipped,
    total: wrong + skipped,
    lost: lostMarks({ wrong, skipped }, whole.marking),
    lostToWrong: wrongMarks(wrong, whole.marking),
    rightsKnown: false,
  };
}

/**
 * Where to work: topics for sections that have them, and the section itself
 * for the rest, so every lost mark is counted even in a half-filled result.
 */
export function areas(r: Result, exam: ExamConfig): Area[] {
  if (marksOnly(r)) return [];
  const e = withPattern(exam, r.pattern);
  const rest = countedSections(r, e).map((s) => (s.topics.length === 0 ? sectionArea(s, e) : unplaced(s, e)));
  return [...topicAreas([r], exam), ...rest].filter((a) => a.lost > 0).sort(byLoss);
}

export type Quadrant = 'fix' | 'later' | 'keep' | 'fine';
export const WEAK_BELOW = 0.7;
export const OFTEN_FROM = 2;

/**
 * Sorts topics by two questions: does it come up often, and is it weak?
 * One miss can be a slip, so "fix first" needs at least two.
 */
export function topicMap(list: Area[]): Record<Quadrant, Area[]> {
  const out: Record<Quadrant, Area[]> = { fix: [], later: [], keep: [], fine: [] };
  for (const a of list) {
    if (!a.topic || !a.rightsKnown) continue;
    const weak = a.right / a.total < WEAK_BELOW;
    const often = a.topic.perPaper >= OFTEN_FROM;
    const sure = a.wrong + a.skipped >= 2;
    out[weak ? (often && sure ? 'fix' : 'later') : often ? 'keep' : 'fine'].push(a);
  }
  return out;
}

/* --------------------------- Gap, what-if, guesses --------------------------- */

/** Marks gained if `right` questions in this area were right. Mistakes shrink in proportion. */
export function gainFrom(a: Area, right: number): number {
  const m = a.marking;
  const misses = a.wrong + a.skipped;
  if (misses === 0) return 0;
  const next = Math.min(a.total, Math.max(0, right));
  const before = a.right * m.correct + a.wrong * m.wrong;
  const wrongLeft = a.wrong * Math.min(1, (a.total - next) / misses);
  return next * m.correct + wrongLeft * m.wrong - before;
}

/**
 * A new score if these areas improved to `right`. Counts the penalty for
 * leaving too many, since answering skipped questions also brings that down.
 */
export function improvedBy(score: Score, list: Area[], right: Record<string, number>, exam: ExamConfig): number {
  let gain = 0;
  let answered = 0;
  for (const a of list) {
    const next = right[a.id] ?? a.right;
    gain += gainFrom(a, next);
    const misses = a.wrong + a.skipped;
    if (misses > 0) answered += a.skipped * Math.min(1, (next - a.right) / misses);
  }
  return gain + (score.lost.idle > 0 ? score.lost.idle - idlePenalty(score.skipped - answered, exam) : 0);
}

export interface GapStep {
  area: Area;
  /** Extra right answers to aim for. */
  extra: number;
  gain: number;
}

/**
 * The shortest realistic route to a target: work down the biggest losses,
 * asking for no more than half of the missed questions in each. `gainOf` gives
 * the marks gained when these areas reach this many right answers.
 */
export function routeToTarget(
  list: Area[],
  gap: number,
  gainOf: (right: Record<string, number>) => number = (right) => list.reduce((n, a) => n + gainFrom(a, right[a.id] ?? a.right), 0),
): { steps: GapStep[]; covered: number } {
  const steps: GapStep[] = [];
  const right: Record<string, number> = {};
  let covered = 0;
  for (const area of list) {
    if (covered >= gap) break;
    const limit = Math.ceil((area.wrong + area.skipped) / 2);
    const before = covered;
    let extra = 0;
    while (extra < limit && covered < gap) {
      right[area.id] = area.right + ++extra;
      covered = gainOf(right);
    }
    if (extra > 0) steps.push({ area, extra, gain: covered - before });
  }
  return { steps, covered };
}

/** Share of guesses that must be right to break even: 1 in 5 at +2 / −0.5. */
export function breakEven(m: MarkingScheme): number {
  return -m.wrong / (m.correct - m.wrong);
}

export function guessNet(g: { total: number; right: number }, m: MarkingScheme): number {
  return g.right * m.correct + (g.total - g.right) * m.wrong;
}

/* ------------------------------ Section cut-offs ------------------------------ */

export interface MinimumCheck {
  sectionId: string;
  name: string;
  score: number;
  /** The minimum, scaled when this test had fewer or more marks than the exam. */
  need: number;
  /** Marks above the minimum; negative when short. */
  margin: number;
}

/** Each section against the minimum the student set for it, in marks of today's paper. */
export function checkMinimums(r: Result, exam: ExamConfig, minimums: Record<string, number>): MinimumCheck[] {
  const e = withPattern(exam, r.pattern);
  return r.sections.flatMap((s) => {
    const today = exam.sections.find((x) => x.id === s.sectionId);
    const minimum = minimums[s.sectionId];
    if (!today || !minimum) return [];
    const { score, max } = scoreOf(s, markingOf(s.sectionId, e));
    const need = (minimum / sectionMarks(today)) * max;
    return [{ sectionId: s.sectionId, name: today.name, score, need, margin: score - need }];
  });
}

/* ---------------------------- Order and time in the exam ---------------------------- */

const SURE = 0.75;
const SHAKY = 0.5;

/** Which question sets to start with and which to leave, from the student's own accuracy where there is some. */
export function attemptOrder(s: SectionResult, config: SectionConfig): Record<'first' | 'then' | 'last', Topic[]> {
  const out = { first: [] as Topic[], then: [] as Topic[], last: [] as Topic[] };
  const known = s.topics.length > 0 && rightsPlaced(s);
  for (const t of config.topics) {
    const mine = known ? s.topics.find((x) => x.topicId === t.id) : undefined;
    if (!mine && t.perPaper === 0) continue;
    const tried = mine ? mine.right + mine.wrong : 0;
    // One answer proves nothing, so then the usual speed of the question type decides.
    const sure = mine && tried >= 2 ? mine.right / tried : null;
    if (sure !== null && sure < SHAKY) out.last.push(t);
    else if (sure !== null ? sure >= SURE && t.speed !== 'slow' : t.speed === 'quick') out.first.push(t);
    else if (sure === null && t.speed === 'slow') out.last.push(t);
    else out.then.push(t);
  }
  return out;
}

/** One line on time in a section. Null when time or attempts aren't known. */
export function timeAdvice(s: SectionResult, config: SectionConfig, exam: ExamConfig): string | null {
  const attempted = s.right + s.wrong;
  if (!s.minutes || attempted === 0) return null;
  const limit = config.durationMinutes;
  const pace = Math.round((s.minutes * 60) / attempted);
  const good = config.goodAttempts?.[0];
  const aim = good && Math.round((good.to / good.of) * s.total);
  const slow = aim && attempted < aim ? `You take ${pace} seconds a question. To attempt ${aim} in ${limit} minutes, aim for ${Math.floor((limit * 60) / aim)}, or leave long sets sooner.` : null;

  // No limit of its own: what matters is how the shared time was split.
  if (exam.sharedClock?.sections.includes(config.id)) {
    if (s.minutes > limit * 1.15) return `${s.minutes} minutes here, against about ${limit} in a balanced split of ${exam.sharedClock.minutes}. The other sections paid for it.`;
    return slow ?? `${s.minutes} minutes, close to a balanced split of about ${limit}. Spend it on getting more of them right.`;
  }
  const left = Math.round(limit - s.minutes);
  if (left >= 2) {
    const more = Math.min(s.total - attempted, Math.floor((left * 60) / pace));
    return `${plural(left, 'minute')} of ${limit} unused.${more > 0 ? ` At your pace of ${pace} seconds each, that is ${plural(more, 'more question')}.` : ' Use it to check your answers.'}`;
  }
  return slow ?? `You used the full ${limit} minutes and attempted enough. Spend the time on getting more of them right.`;
}

/* ------------------------------------- Calls ------------------------------------- */

interface Percentile {
  name: string;
  /** Null when unknown. */
  value: number | null;
  /** When marks are too low to estimate: all that is known is that it is below this. */
  under?: number;
}

export interface Call {
  name: string;
  url: string;
  /** Where the student is below what is asked. */
  short: (Percentile & { need: number })[];
  /** Percentiles that are asked for but can't be judged. With `short` empty too, every minimum is cleared. */
  unknown: string[];
}

/**
 * Compares percentiles with what institutes ask for. Entered percentiles come
 * first; for a raw score, an estimate from the marks can stand in.
 */
export function calls(r: Result, exam: ExamConfig, category: string): { list: Call[]; estimated: boolean } {
  const table = exam.calls!;
  const e = withPattern(exam, r.pattern);
  const raw = !isNormalised(r, exam);
  let estimated = false;
  /** `share` of full marks, so older papers and shorter tests compare fairly. */
  const guess = (share: number, full: number, points: (readonly [number, number])[] | undefined): Omit<Percentile, 'name'> => {
    if (!raw || !points) return { value: null };
    estimated = true;
    const value = percentileFor(share * full, points);
    return value === null ? { value, under: points[0][0] } : { value };
  };
  const whole = r.sections.some((s) => s.sectionId === OVERALL) || mainSections(e).every((x) => r.sections.some((s) => s.sectionId === x.id));
  const all = overall(r, exam);
  const mine: Percentile[] = [
    { name: 'Total', ...(r.percentile !== null ? { value: r.percentile } : whole ? guess(all.score / all.max, fullMarks(exam), exam.percentiles?.total.map((p) => [p.percentile, p.marks])) : { value: null }) },
    ...table.sections.map((id) => {
      const s = r.sections.find((x) => x.sectionId === id);
      const score = s && scoreOf(s, markingOf(id, e));
      const config = exam.sections.find((x) => x.id === id)!;
      return { name: config.shortName, ...(s?.percentile !== undefined ? { value: s.percentile } : score ? guess(score.score / score.max, sectionMarks(config), exam.percentiles?.sections?.[id]) : { value: null }) };
    }),
  ];
  const list = table.rows.flatMap((row) => {
    const needs = row.needs[category];
    if (!needs) return [];
    const out: Call = { name: row.name, url: row.url, short: [], unknown: [] };
    needs.forEach((need, i) => {
      const p = mine[i];
      if (p.value !== null ? p.value < need : p.under !== undefined && need >= p.under) out.short.push({ ...p, need });
      else if (p.value === null) out.unknown.push(p.name);
    });
    return [out];
  });
  return { list, estimated };
}

/* --------------------------------- Progress --------------------------------- */

export interface TrendPoint {
  id: string;
  number: number;
  name: string;
  date: string;
  score: number;
  max: number;
  /** Score ÷ maximum; can be negative. */
  percent: number;
  /** Null when only the marks are known. */
  accuracy: number | null;
  /** Share of questions attempted; null in the same case. */
  attempted: number | null;
}

/** One point per result, oldest first. Percentages keep tests of different lengths comparable. */
export function trend(results: Result[], exam: ExamConfig): TrendPoint[] {
  return [...results]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    .map((r, i) => {
      const s = overall(r, exam);
      return {
        id: r.id,
        number: i + 1,
        name: r.name,
        date: r.date,
        score: s.score,
        max: s.max,
        percent: s.max ? s.score / s.max : 0,
        accuracy: marksOnly(r) ? null : s.accuracy,
        attempted: marksOnly(r) ? null : s.attemptRate,
      };
    });
}

/** Each exam section across results, for the home tiles. Sections never entered are left out. */
export function sectionTotals(results: Result[], exam: ExamConfig): { sectionId: string; score: Score }[] {
  return exam.sections.flatMap((sec) => {
    const parts = results.flatMap((r) => r.sections.filter((s) => s.sectionId === sec.id && s.basis !== 'marks'));
    if (parts.length === 0) return [];
    const sum = (f: (s: SectionResult) => number) => parts.reduce((n, s) => n + f(s), 0);
    return [
      {
        sectionId: sec.id,
        score: scoreOf({ total: sum((s) => s.total), right: sum((s) => s.right), wrong: sum((s) => s.wrong), minutes: null }, sec.marking),
      },
    ];
  });
}
