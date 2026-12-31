import { useTranslation } from 'react-i18next';
import { Button } from '../ui';
import { CodeScanner } from './CodeScanner';
import { PairPasswordForm } from './PairPasswordForm';
import { usePairDevice } from './usePairDevice';

/** First run on a new device: scan the other device's codes, then enter its password. */
export function PairDevice({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation();
  const pairing = usePairDevice();

  return (
    <>
      {pairing.hasData ? (
        <PairPasswordForm pairing={pairing} />
      ) : (
        <CodeScanner onText={pairing.onText} progress={pairing.progress} />
      )}
      <Button variant="text" fullWidth disabled={pairing.isLoading} onClick={onBack}>
        {t('pair.skip')}
      </Button>
    </>
  );
}
