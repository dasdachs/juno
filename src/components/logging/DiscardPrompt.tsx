import { useEffect, useRef } from 'react';
import { Button } from '../ui';
import type { DraftGuard } from './useDraftGuard';

/** Replaces the form's action row until the user decides about their changes. */
export function DiscardPrompt({ guard }: { guard: DraftGuard }) {
  const row = useRef<HTMLDivElement>(null);

  // Focusing the safe choice also scrolls the question into view on long forms.
  useEffect(() => {
    row.current?.querySelector('button')?.focus();
  }, []);

  return (
    <div className="stack tight log-actions">
      <p role="alert" className="small-text error-text center-align">
        Discard your changes? They haven't been saved.
      </p>
      <div className="log-actions-row" ref={row}>
        <Button variant="text" onClick={guard.keepEditing}>
          Keep editing
        </Button>
        <span className="log-actions-spacer" />
        <Button variant="danger" onClick={guard.discard}>
          Discard
        </Button>
      </div>
    </div>
  );
}
