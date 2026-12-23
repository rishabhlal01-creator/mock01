import { ChevronLeft, Eraser, Flag } from 'lucide-react';
import { Button, IconButton } from '../ui/Button';

interface Props {
  canGoBack: boolean;
  canClear: boolean;
  onPrev: () => void;
  onClear: () => void;
  onMark: () => void;
  onSave: () => void;
}

/** Inline under the question on desktop; pinned to the bottom of the screen on mobile. */
export function ActionBar({ canGoBack, canClear, onPrev, onClear, onMark, onSave }: Props) {
  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <IconButton label="Previous question (P)" variant="secondary" onClick={onPrev} disabled={!canGoBack}>
        <ChevronLeft size={18} aria-hidden />
      </IconButton>
      <Button variant="ghost" icon={<Eraser size={16} aria-hidden />} onClick={onClear} disabled={!canClear} shortcut="C" className="max-sm:px-3">
        <span className="max-sm:sr-only">Clear</span>
      </Button>
      <span className="flex-1" />
      <Button variant="secondary" icon={<Flag size={16} aria-hidden className="max-sm:hidden" />} onClick={onMark} shortcut="M" className="max-sm:px-4">
        <span className="max-sm:hidden">Mark for review &amp; next</span>
        <span className="sm:hidden">Mark &amp; next</span>
      </Button>
      <Button variant="primary" onClick={onSave} shortcut="↵" className="max-sm:px-4">
        Save &amp; next
      </Button>
    </div>
  );
}
