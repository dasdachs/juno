import { useTranslation } from 'react-i18next';
import { Button } from '../ui';

interface DayCountActionsProps {
  onChange: (value?: number) => void;
  onNext: () => void;
}

/** "I don't know" (clears the answer and moves on) above the primary Continue button. */
export function DayCountActions({ onChange, onNext }: DayCountActionsProps) {
  const { t } = useTranslation();
  return (
    <div className="stack tight">
      <Button
        variant="text"
        fullWidth
        onClick={() => {
          onChange(undefined);
          onNext();
        }}
      >
        {t('setup.dontKnow')}
      </Button>
      <Button onClick={onNext} fullWidth>
        {t('common.continue')}
      </Button>
    </div>
  );
}
