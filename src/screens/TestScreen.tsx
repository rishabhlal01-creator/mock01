import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { CircleCheck, Keyboard, LayoutGrid, LogOut, Moon, Sun, TriangleAlert } from 'lucide-react';
import { getExam } from '../config/exams';
import { currentQuestionId, sectionSummary } from '../engine/session';
import { useTestSession } from '../hooks/useTestSession';
import { DESKTOP, useMediaQuery } from '../hooks/useMediaQuery';
import { useShortcuts } from '../hooks/useShortcuts';
import { useTheme } from '../hooks/useTheme';
import { ActionBar } from '../components/test/ActionBar';
import { Palette } from '../components/test/Palette';
import { QuestionPanel } from '../components/test/QuestionPanel';
import { SectionSteps } from '../components/test/SectionSteps';
import { ShortcutsDialog } from '../components/test/ShortcutsDialog';
import { SubmitDialog } from '../components/test/SubmitDialog';
import { Timer } from '../components/test/Timer';
import { Button, IconButton } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Dialog';
import { TopBar } from '../components/ui/TopBar';
import { Skeleton } from '../components/ui/Skeleton';
import { ErrorState } from '../components/ui/State';
import { Toast } from '../components/ui/Toast';

export function TestScreen() {
  const { attemptId = '' } = useParams();
  const { state, dispatch, saveError } = useTestSession(attemptId);

  if (state.status === 'loading') return <TestSkeleton />;
  if (state.status === 'missing') {
    return (
      <ErrorState
        title="Test not found"
        description="This test isn't saved in this browser. It may have been deleted, or started on another device."
        action={<HomeLink />}
      />
    );
  }
  if (state.status === 'error') {
    return (
      <ErrorState
        title="Couldn't open your test"
        description="Your browser blocked access to saved data. Private browsing can cause this. Try a normal window."
        action={<HomeLink />}
      />
    );
  }
  if (state.session.status === 'submitted') return <Navigate to={`/result/${attemptId}`} replace />;
  return <RunningTest session={state.session} dispatch={dispatch} saveError={saveError} />;
}

function HomeLink() {
  return (
    <Link to="/" className="text-sm font-medium text-accent underline-offset-4 hover:underline">
      Go to home
    </Link>
  );
}

type Running = ReturnType<typeof useTestSession>;
type ReadySession = Extract<Running['state'], { status: 'ready' }>['session'];

function RunningTest({
  session,
  dispatch,
  saveError,
}: {
  session: ReadySession;
  dispatch: Running['dispatch'];
  saveError: boolean;
}) {
  const isDesktop = useMediaQuery(DESKTOP);
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const exam = getExam(session.examId)?.config;
  const section = session.paper.sections[session.sectionIndex];
  const shortName = exam?.sections.find((x) => x.id === section.id)?.shortName ?? section.name;
  const progress = session.sections[session.sectionIndex];
  const qid = currentQuestionId(session);
  const question = session.paper.questions[qid];
  const response = session.responses[qid];
  const isLast = session.sectionIndex === session.paper.sections.length - 1;
  const counts = sectionSummary(session, session.sectionIndex);

  // Tell the student when a section changes, whether by time or by choice.
  const lastSection = useRef(session.sectionIndex);
  useEffect(() => {
    if (lastSection.current !== session.sectionIndex) {
      lastSection.current = session.sectionIndex;
      setSubmitOpen(false);
      setDirection('next');
      setToast(`Now on: ${section.name}`);
    }
  }, [session.sectionIndex, section.name]);
  const clearToast = useCallback(() => setToast(null), []);

  const go = (index: number) => {
    setDirection(index >= session.questionIndex ? 'next' : 'prev');
    dispatch({ type: 'go', index });
    setSheetOpen(false);
  };
  const actions = {
    select: (option: number) => dispatch({ type: 'select', option }),
    save: () => {
      setDirection('next');
      dispatch({ type: 'save-next' });
    },
    mark: () => {
      setDirection('next');
      dispatch({ type: 'mark-next' });
    },
    clear: () => dispatch({ type: 'clear' }),
    prev: () => {
      setDirection('prev');
      dispatch({ type: 'prev' });
    },
  };

  const optionKeys = Object.fromEntries(
    question.options.flatMap((_, i) => [
      [String(i + 1), () => actions.select(i)],
      ['abcdefgh'[i], () => actions.select(i)],
    ]),
  );
  useShortcuts({
    ...optionKeys,
    Enter: actions.save,
    n: actions.save,
    m: actions.mark,
    c: actions.clear,
    p: actions.prev,
    ArrowLeft: actions.prev,
    g: () => (isDesktop ? document.getElementById('palette')?.querySelector('button')?.focus() : setSheetOpen(true)),
    '?': () => setShortcutsOpen(true),
  });

  const submitButton = (
    <Button variant={isLast ? 'primary' : 'secondary'} className="w-full" onClick={() => setSubmitOpen(true)}>
      {isLast ? 'Submit test' : 'Finish section'}
    </Button>
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar className="max-w-6xl max-sm:gap-1.5 max-sm:px-3">
        <IconButton variant="secondary" label="Save and exit. The timer pauses until you resume." onClick={() => navigate('/')}>
          <LogOut size={18} aria-hidden className="-scale-x-100" />
        </IconButton>
        <div className="min-w-0 flex-1 text-center sm:px-3 sm:text-left">
          <p className="truncate text-xs text-text-subtle">{exam?.name ?? 'Mock test'}</p>
          <h1 className="truncate text-base font-normal">
              <span className="max-sm:hidden">{section.name}</span>
              <span className="sm:hidden">{shortName}</span>
            </h1>
        </div>
        <Timer remainingMs={progress.remainingMs} totalMs={section.durationMs} />
        <IconButton variant="secondary" label="Keyboard shortcuts (?)" onClick={() => setShortcutsOpen(true)} className="max-sm:hidden">
          <Keyboard size={18} aria-hidden />
        </IconButton>
        <IconButton variant="secondary" label={theme === 'dark' ? 'Use the light Sand theme' : 'Use the dark Sage theme'}
          onClick={toggle}
          className="max-sm:hidden"
        >
          {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
        </IconButton>
        {!isDesktop && (
          <IconButton variant="secondary" label="Open question palette (G)" onClick={() => setSheetOpen(true)}>
            <LayoutGrid size={18} aria-hidden />
          </IconButton>
        )}
      </TopBar>

      {saveError && (
        <div
          role="alert"
          className="mx-3 mt-3 flex items-center justify-center gap-2 rounded-md bg-warning-subtle px-4 py-3 text-sm text-warning sm:mx-auto"
        >
          <TriangleAlert size={16} aria-hidden />
          This browser isn't saving your progress. Refreshing or closing this page will lose the test.
        </div>
      )}

      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-8 px-4 pt-2 pb-32 sm:pt-4 lg:grid-cols-[minmax(0,1fr)_calc(var(--spacing)*80)] lg:px-8 lg:pb-12">
        <div className="flex min-w-0 flex-col gap-6">
          <SectionSteps session={session} />
          <Card className="p-6 sm:p-8">
            <QuestionPanel
              question={question}
              number={session.questionIndex + 1}
              total={section.questionIds.length}
              response={response}
              draft={session.draft}
              direction={direction}
              onSelect={actions.select}
            />
          </Card>
          {isDesktop && (
            <ActionBar
              canGoBack={session.questionIndex > 0}
              canClear={session.draft !== null || response.selected !== null}
              onPrev={actions.prev}
              onClear={actions.clear}
              onMark={actions.mark}
              onSave={actions.save}
            />
          )}
        </div>

        {isDesktop && (
          <aside id="palette" className="self-start lg:sticky lg:top-24">
            <Card className="flex flex-col gap-6 p-6">
              <div className="flex items-baseline justify-between">
                <h2 className="text-base font-semibold">Questions</h2>
                <span className="text-xs text-text-subtle tabular">
                  {counts.answered + counts['answered-marked']} of {section.questionIds.length} answered
                </span>
              </div>
              <Palette session={session} onGo={go} />
              {submitButton}
            </Card>
          </aside>
        )}
      </main>

      {!isDesktop && <div aria-hidden className="fixed inset-x-0 bottom-0 z-10 h-28 fade-bottom" />}
      {!isDesktop && (
        <div className="fixed inset-x-3 bottom-[max(calc(var(--spacing)*3),env(safe-area-inset-bottom))] z-20 rounded-full glass-float glass-edge p-2 shadow-e2">
          <ActionBar
            canGoBack={session.questionIndex > 0}
            canClear={session.draft !== null || response.selected !== null}
            onPrev={actions.prev}
            onClear={actions.clear}
            onMark={actions.mark}
            onSave={actions.save}
          />
        </div>
      )}

      <Modal variant="sheet" open={sheetOpen && !isDesktop} onClose={() => setSheetOpen(false)} title={section.name}>
        <div className="flex flex-col gap-6">
          <Palette session={session} onGo={go} />
          {submitButton}
        </div>
      </Modal>
      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <SubmitDialog
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
        onConfirm={() => {
          setSubmitOpen(false);
          setSheetOpen(false);
          dispatch({ type: 'finish-section', now: Date.now() });
        }}
        isLast={isLast}
        sectionName={section.name}
        remainingMs={progress.remainingMs}
        counts={counts}
      />
      <Toast
        message={toast}
        icon={<CircleCheck size={16} aria-hidden className="text-success" />}
        onDone={clearToast}
      />
    </div>
  );
}

function TestSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col" aria-busy="true" aria-label="Loading test">
      <Skeleton className="mx-4 my-4 h-12 rounded-full" />
      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-8 px-4 pt-6 lg:grid-cols-[minmax(0,1fr)_calc(var(--spacing)*80)] lg:px-8">
        <div className="flex flex-col gap-6">
          <Skeleton className="h-6" />
          <Card className="flex flex-col gap-4 p-8">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-6 w-3/4" />
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </Card>
        </div>
        <Skeleton className="hidden h-96 lg:block" />
      </div>
    </div>
  );
}
