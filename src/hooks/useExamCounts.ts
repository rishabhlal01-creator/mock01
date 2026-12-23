import { useEffect, useState } from 'react';
import type { ExamEntry } from '../config/exams';

/** How many questions each section will actually have, given the current bank. */
export function useExamCounts(exam: ExamEntry | undefined): number[] | null {
  const [counts, setCounts] = useState<number[] | null>(null);
  useEffect(() => {
    if (!exam) return;
    exam.loadQuestions().then((bank) =>
      setCounts(
        exam.config.sections.map((s) => Math.min(s.questionCount, bank.filter((q) => q.section === s.id).length)),
      ),
    );
  }, [exam]);
  return counts;
}
