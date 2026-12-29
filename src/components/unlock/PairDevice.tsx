import { isIosBrowserTab } from '../../lib/platform';
import { Button, Notice } from '../ui';
import { CodeScanner } from './CodeScanner';
import { PairPasswordForm } from './PairPasswordForm';
import { usePairDevice } from './usePairDevice';

/** First run on a new device: scan the other device's codes, then enter its password. */
export function PairDevice({ onBack }: { onBack: () => void }) {
  const pairing = usePairDevice();

  return (
    <>
      {isIosBrowserTab() && (
        <Notice tone="warning" title="Add Juno to your Home Screen first">
          Tap Share, then Add to Home Screen, and continue from there. The Home Screen app
          cannot see data saved in this browser.
        </Notice>
      )}
      {pairing.hasData ? (
        <PairPasswordForm pairing={pairing} />
      ) : (
        <CodeScanner onText={pairing.onText} progress={pairing.progress} />
      )}
      <Button variant="text" fullWidth disabled={pairing.isLoading} onClick={onBack}>
        Start without another device
      </Button>
    </>
  );
}
