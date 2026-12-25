import { useState, type CSSProperties } from 'react';
import { RotateCcw } from 'lucide-react';
import { breakEven, guessNet, improvedBy, routeToTarget, type Area } from '../../engine/insights';
import { fullMarks, markingOf, oneMarking, type Score } from '../../engine/score';
import { OVERALL, type ExamConfig, type Result } from '../../engine/types';
import { cn } from '../../lib/cn';
import { formatChange, formatMarks, formatPercent, formatScore } from '../../lib/format';
import { NumberField } from '../form/Fields';
import { Meter } from '../ui/Bars';
import { Button } from '../ui/Button';
import { Block } from './Block';
import { PercentileFinder } from './Calls';
import { CutoffFinder } from './Cutoffs';

/** How far the score is from the student's own target, and the shortest way there. */
export function Gap({
  score,
  exam,
  list,
  target,
  normalised = false,
  onTarget,
}: {
  score: Score;
  exam: ExamConfig;
  list: Area[];
  target: number | null;
  /** True for an official scorecard. */
  normalised?: boolean;
  onTarget: (t: number | null) => void;
}) {
  const examMax = fullMarks(exam);
  const [text, setText] = useState(target === null ? '' : String(target));
  const typed = text.trim() === '' ? null : Number(text);
  const valid = typed === null || (typed > 0 && typed <= examMax);
  // Shorter tests are compared at the same percentage.
  const goal = target === null ? null : (target / examMax) * score.max;
  const gap = goal === null ? 0 : goal - score.score;
  const route = routeToTarget(list, gap, (right) => improvedBy(score, list, right, exam));
  const use = (n: number) => {
    setText(String(n));
    onTarget(n);
  };
  return (
    <Block title="Gap to your target" note={`Set the score you want. ${exam.targetNote}`}>
      <NumberField
        label={`Target score out of ${examMax}`}
        value={text}
        placeholder={`Such as ${exam.percentiles ? exam.percentiles.total.find((p) => p.percentile === 95)!.marks : 150}`}
        className="max-w-60"
        error={valid ? undefined : `Between 1 and ${examMax}`}
        onChange={(v) => {
          setText(v);
          const n = v.trim() === '' ? null : Number(v);
          if (n === null || (n > 0 && n <= examMax)) onTarget(n);
        }}
      />
      {exam.cutoffs && (
        <CutoffFinder
          table={exam.cutoffs}
          examMax={examMax}
          share={score.score / score.max}
          normalised={normalised}
          onUse={use}
        />
      )}
      {exam.percentiles && <PercentileFinder exam={exam} score={score} raw={!normalised} onUse={use} />}
      {goal !== null && (
        <>
          <div className="flex flex-col gap-2">
            <p className="text-lg">
              {gap > 0 ? (
                <>
                  <span className="font-semibold">{formatMarks(gap)} marks</span> to go
                </>
              ) : (
                <>You're there, with {formatMarks(-gap)} marks to spare</>
              )}
            </p>
            <Meter value={score.score / goal} label="Progress to target" className="h-3" />
            <p className="text-xs text-text-subtle">
              {formatScore(score.score)} now, {formatScore(goal)} needed
              {score.max !== examMax && ` (this test had ${formatScore(score.max)} marks, so your target is scaled to match)`}
              {exam.cutoffs && !normalised && '. Your marks are raw. If your target comes from a cut-off, that is normalised, so leave yourself room.'}
            </p>
          </div>
          {gap > 0 && route.steps.length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className="text-base font-medium">{route.covered >= gap ? 'One way to get there' : `This covers ${formatMarks(route.covered)} of it`}</h3>
              <ul className="divide-y divide-border border-y border-border">
                {route.steps.map((s) => (
                  <li key={s.area.id} className="flex items-baseline justify-between gap-4 py-3 text-sm">
                    <span>
                      {s.extra} more right in <span className="font-medium">{s.area.name}</span>
                    </span>
                    <span className="shrink-0 font-medium">{formatChange(Math.round(s.gain * 10) / 10)}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-text-subtle">
                {route.covered >= gap
                  ? 'It never asks you to fix more than half of what you missed in one place.'
                  : 'Closing the rest means getting more than half of your missed questions right. Set a nearer target first, then move it up.'}
              </p>
            </div>
          )}
        </>
      )}
    </Block>
  );
}

const SLIDERS = 6;

/** Sliders that answer "what if I got better at this?" with a new score. */
export function WhatIf({ score, list, exam }: { score: Score; list: Area[]; exam: ExamConfig }) {
  const [right, setRight] = useState<Record<string, number>>({});
  const items = list.filter((a) => a.rightsKnown).slice(0, SLIDERS);
  if (items.length === 0) return null;
  const gain = improvedBy(score, items, right, exam);
  return (
    <Block title="What if you improved?" note="Move a slider to see your new score. These are the places where you lost the most.">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-md bg-surface-subtle p-5" aria-live="polite">
        <p>
          <span className="block text-sm text-text-muted">New score</span>
          <span className="text-4xl font-light">{formatScore(Math.round((score.score + gain) * 10) / 10)}</span>
          <span className="text-text-subtle"> / {formatScore(score.max)}</span>
        </p>
        <p className={cn('text-lg', gain > 0 ? 'text-success' : 'text-text-subtle')}>{gain > 0 ? `${formatChange(Math.round(gain * 10) / 10)} marks` : 'No change yet'}</p>
      </div>
      <ul className="grid gap-x-10 gap-y-4 md:grid-cols-2">
        {items.map((a) => {
          const value = right[a.id] ?? a.right;
          return (
            <li key={a.id}>
              <label className="flex flex-col text-sm">
                <span className="flex justify-between gap-4">
                  <span>{a.name}</span>
                  <span className="shrink-0 text-text-muted">
                    {value > a.right && `${a.right} → `}
                    <span className="font-medium text-text">{value}</span> of {a.total} right
                  </span>
                </span>
                <input
                  type="range"
                  style={{ '--fill': `${((value - a.right) / (a.total - a.right)) * 100}%` } as CSSProperties}
                  min={a.right}
                  max={a.total}
                  value={value}
                  aria-valuetext={`${value} of ${a.total} right`}
                  onChange={(e) => setRight({ ...right, [a.id]: Number(e.target.value) })}
                />
              </label>
            </li>
          );
        })}
      </ul>
      {gain > 0 && (
        <Button className="self-start" icon={<RotateCcw size={16} aria-hidden />} onClick={() => setRight({})}>
          Reset
        </Button>
      )}
    </Block>
  );
}

/** Did guessing help? Only answerable when the student remembers their guesses. */
export function Guesses({ result, exam }: { result: Result; exam: ExamConfig }) {
  const one = exam.guess?.marking ?? oneMarking(exam);
  // Guesses aren't tied to a section, so they are valued as average questions.
  const marking = one ?? markingOf(OVERALL, exam);
  const need = breakEven(marking);
  const rule = `${one ? `At ${formatChange(one.correct)} and ${formatScore(one.wrong)}` : `With ${formatPercent(-marking.wrong / marking.correct)} of a question's marks lost for a wrong answer`}, a guess pays off if you're right more than 1 time in ${Math.round(1 / need)}.${exam.guess ? ` ${exam.guess.note}` : ''}`;
  const g = result.guesses;
  if (!g) {
    return (
      <Block title="Was guessing worth it?" note={exam.guess ? rule : `${rule} So if you can rule out even one option, a guess is usually worth it.`}>
        <p className="text-sm text-text-muted">To check your own guesses, edit this result and add how many you guessed and how many were right.</p>
      </Block>
    );
  }
  const net = guessNet(g, marking);
  return (
    <Block title="Was guessing worth it?" note={rule}>
      <p className="text-lg">
        {net > 0 ? 'Yes. ' : net < 0 ? 'Not this time. ' : 'It made no difference. '}
        {g.total} guesses, {g.right} right ({formatPercent(g.right / g.total)}): {(!one || exam.guess) && 'about '}
        <span className={cn('font-semibold', net > 0 ? 'text-success' : net < 0 && 'text-danger')}>{formatChange(Math.round(net * 10) / 10)} marks</span>
      </p>
    </Block>
  );
}
