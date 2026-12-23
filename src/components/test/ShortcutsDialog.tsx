import { Kbd } from '../ui/Kbd';
import { Modal } from '../ui/Dialog';

const SHORTCUTS: [string[], string][] = [
  [['1', '2', '3', '4'], 'Choose an option (or A–D)'],
  [['Enter', 'N'], 'Save & next'],
  [['M'], 'Mark for review & next'],
  [['C'], 'Clear answer'],
  [['P', '←'], 'Previous question'],
  [['G'], 'Open the question palette'],
  [['?'], 'Show this list'],
  [['Esc'], 'Close a dialog'],
];

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts">
      <dl className="flex flex-col divide-y divide-border">
        {SHORTCUTS.map(([keys, label]) => (
          <div key={label} className="flex items-center justify-between gap-4 py-3">
            <dt className="text-sm text-text-muted">{label}</dt>
            <dd className="flex shrink-0 gap-1">
              {keys.map((k) => (
                <Kbd key={k}>{k}</Kbd>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
