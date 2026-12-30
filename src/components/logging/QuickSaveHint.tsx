import { Button } from '../ui';

/** Stands in for the notes and buttons while choosing an option saves right away. */
export function QuickSaveHint({ onAddNote }: { onAddNote: () => void }) {
  return (
    <div className="log-actions-row">
      <p className="supporting">Tap one to save it.</p>
      <span className="log-actions-spacer" />
      <Button variant="text" icon="edit_note" onClick={onAddNote}>
        Add a note
      </Button>
    </div>
  );
}
