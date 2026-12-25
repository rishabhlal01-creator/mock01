import { exams } from '../config/exams';
import { chooseExam, useExam } from '../hooks/useExam';
import { Segmented } from './ui/Segmented';

/** Moves the whole app between exams. Each keeps its own results, target and plan. */
export function ExamSwitch() {
  const exam = useExam();
  return (
    <div className="flex">
      <Segmented label="Exam" value={exam.id} onChange={chooseExam} options={exams.map((e) => ({ value: e.id, label: e.shortName ?? e.name }))} />
    </div>
  );
}
