import { scoreSession } from './scoring';
import type { MarkingScheme, Session } from './types';

interface Tally {
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  timeMs: number;
}

export interface TopicStat extends Tally {
  topic: string;
  sectionId: string;
  sectionName: string;
  /** Correct ÷ attempted (0–1); 0 when nothing was attempted. */
  accuracy: number;
  /** Correct ÷ all questions seen (0–1). Skipping counts against a topic. */
  mastery: number;
  avgTimeMs: number;
}

export interface SectionStat extends Tally {
  id: string;
  name: string;
  score: number;
  maxScore: number;
  accuracy: number;
  avgTimeMs: number;
}

export interface TrendPoint {
  attemptId: string;
  /** 1-based attempt number, oldest first. */
  number: number;
  date: number;
  score: number;
  maxScore: number;
  /** Score as a share of the maximum, 0–1 (can be negative). */
  percent: number;
  accuracy: number;
}

const ratio = (a: number, b: number) => (b === 0 ? 0 : a / b);

/** Every question of the given attempts, with its outcome. */
function* outcomes(attempts: Session[]) {
  for (const s of attempts) {
    for (const sec of s.paper.sections) {
      for (const qid of sec.questionIds) {
        const q = s.paper.questions[qid];
        const r = s.responses[qid];
        const result = r.selected === null ? 'skipped' : r.selected === q.answer ? 'correct' : 'wrong';
        yield { section: sec, topic: q.topic, result, timeMs: r.timeMs } as const;
      }
    }
  }
}

export function topicStats(attempts: Session[]): TopicStat[] {
  const map = new Map<string, TopicStat>();
  for (const o of outcomes(attempts)) {
    const key = `${o.section.id}\u0000${o.topic}`;
    let t = map.get(key);
    if (!t) {
      t = {
        topic: o.topic,
        sectionId: o.section.id,
        sectionName: o.section.name,
        total: 0,
        correct: 0,
        wrong: 0,
        skipped: 0,
        timeMs: 0,
        accuracy: 0,
        mastery: 0,
        avgTimeMs: 0,
      };
      map.set(key, t);
    }
    t.total++;
    t[o.result]++;
    t.timeMs += o.timeMs;
  }
  return [...map.values()].map((t) => ({
    ...t,
    accuracy: ratio(t.correct, t.correct + t.wrong),
    mastery: ratio(t.correct, t.total),
    avgTimeMs: ratio(t.timeMs, t.total),
  }));
}

/**
 * The topics to study next: lowest share of questions answered correctly,
 * then most wrong answers, then slowest. Topics with every question right
 * are never "weak".
 */
export function weakestTopics(stats: TopicStat[], count = 3): TopicStat[] {
  return stats
    .filter((t) => t.mastery < 1)
    .sort((a, b) => a.mastery - b.mastery || b.wrong - a.wrong || b.avgTimeMs - a.avgTimeMs)
    .slice(0, count);
}

/** Totals per section across attempts, in the exam's section order. */
export function sectionStats(attempts: Session[], marking: MarkingScheme): SectionStat[] {
  const map = new Map<string, SectionStat>();
  for (const s of attempts) {
    for (const sec of scoreSession(s, marking).sections) {
      const acc = map.get(sec.id) ?? {
        id: sec.id,
        name: sec.name,
        total: 0,
        correct: 0,
        wrong: 0,
        skipped: 0,
        timeMs: 0,
        score: 0,
        maxScore: 0,
        accuracy: 0,
        avgTimeMs: 0,
      };
      acc.total += sec.total;
      acc.correct += sec.correct;
      acc.wrong += sec.wrong;
      acc.skipped += sec.skipped;
      acc.timeMs += sec.timeMs;
      acc.score += sec.score;
      acc.maxScore += sec.maxScore;
      map.set(sec.id, acc);
    }
  }
  return [...map.values()].map((s) => ({
    ...s,
    accuracy: ratio(s.correct, s.correct + s.wrong),
    avgTimeMs: ratio(s.timeMs, s.total),
  }));
}

/** One point per submitted attempt, oldest first. */
export function trend(attempts: Session[], marking: MarkingScheme): TrendPoint[] {
  return [...attempts]
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((s, i) => {
      const { overall } = scoreSession(s, marking);
      return {
        attemptId: s.id,
        number: i + 1,
        date: s.submittedAt ?? s.createdAt,
        score: overall.score,
        maxScore: overall.maxScore,
        percent: ratio(overall.score, overall.maxScore),
        accuracy: overall.accuracy,
      };
    });
}
