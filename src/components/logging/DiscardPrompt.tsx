import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui';
import type { DraftGuard } from './useDraftGuard';

/** Replaces the form's action row until the user decides about their changes. */
export function DiscardPrompt({ guard }: { guard: DraftGuard }) {
  const { t } = useTranslation();
  const row = useRef<HTMLDivElement>(null);

  // Focusing the safe choice also scrolls the question into view on long forms.
  useEffect(() => {
    row.current?.querySelector('button')?.focus();
  }, []);

  return (
    <div className="stack tight log-actions">
      <p role="alert" className="small-text error-text center-align">
        {t('logging.discardQuestion')}
      </p>
      <div className="log-actions-row" ref={row}>
        <Button variant="text" onClick={guard.keepEditing}>
          {t('logging.keepEditing')}
        </Button>
        <span className="log-actions-spacer" />
        <Button variant="danger" onClick={guard.discard}>
          {t('logging.discard')}
        </Button>
      </div>
    </div>
  );
}
