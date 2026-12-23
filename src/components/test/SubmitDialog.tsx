import { Lock } from 'lucide-react';
import type { PaletteState } from '../../engine/types';
import { formatClock } from '../../lib/format';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Dialog';
import { PaletteLegend } from './Palette';

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLast: boolean;
  sectionName: string;
  remainingMs: number;
  counts: Record<PaletteState, number>;
}

export function SubmitDialog({ open, onClose, onConfirm, isLast, sectionName, remainingMs, counts }: Props) {
  const unanswered = counts['not-answered'] + counts['not-visited'] + counts.marked;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isLast ? 'Submit test?' : 'Finish this section?'}
      footer={
        <>
          <Button onClick={onClose}>Keep working</Button>
          <Button variant="primary" onClick={onConfirm}>
            {isLast ? 'Submit test' : 'Finish section'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <p className="text-sm text-text-muted">
          {sectionName} has <span className="font-semibold text-text tabular">{formatClock(remainingMs)}</span> left.
          {unanswered > 0 && (
            <>
              {' '}
              <span className="font-semibold text-text tabular">{unanswered}</span> question{unanswered === 1 ? ' is' : 's are'}{' '}
              not answered.
            </>
          )}
        </p>
        <PaletteLegend counts={counts} />
        <p className="flex items-start gap-2 rounded-md bg-surface-subtle p-4 text-sm text-text-muted">
          <Lock size={16} aria-hidden className="mt-0.5 shrink-0" />
          {isLast
            ? 'This ends the test. You can then see your score and review every answer.'
            : "The section locks and its unused time is lost. You can't come back to it."}
        </p>
      </div>
    </Modal>
  );
}
