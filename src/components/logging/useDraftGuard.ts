import { useState } from 'react';

/** Asks before a form with unsaved changes is dismissed. */
export function useDraftGuard(values: unknown[], onDismiss: () => void) {
  const current = JSON.stringify(values);
  const [initial] = useState(current);
  const [isAsking, setIsAsking] = useState(false);

  return {
    isAsking,
    requestClose: () => (current === initial ? onDismiss() : setIsAsking(true)),
    keepEditing: () => setIsAsking(false),
    discard: onDismiss,
  };
}

export type DraftGuard = ReturnType<typeof useDraftGuard>;
