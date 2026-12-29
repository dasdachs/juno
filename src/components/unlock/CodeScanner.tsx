import { useWakeLock } from '../../hooks/useWakeLock';
import { Button, Notice } from '../ui';
import { useCodeScanner } from './useCodeScanner';

interface CodeScannerProps {
  onText: (text: string) => void;
  /** Share of the data received so far, 0 to 1. */
  progress: number;
}

/** Camera view with instructions, or an explanation when there is no camera. */
export function CodeScanner({ onText, progress }: CodeScannerProps) {
  const { videoRef, error, retry } = useCodeScanner(onText);
  useWakeLock();
  const percent = Math.floor(progress * 100);

  if (error) {
    return (
      <>
        <Notice tone="error">{error}</Notice>
        <Button variant="tonal" fullWidth onClick={retry}>Try again</Button>
      </>
    );
  }

  return (
    <div className="stack">
      {percent === 0 && (
        <p className="supporting">
          On the device you already use, open Juno and go to Settings, then Add a device. Point
          this camera at the moving code.
        </p>
      )}
      <video ref={videoRef} className="code-scanner" muted playsInline aria-label="Camera view" />
      <progress className="transfer-progress" value={percent} max={100} aria-label="Data received" />
      <p className="supporting center-align">
        {percent === 0 ? 'Looking for a code...' : `Received ${percent}%. Keep the code in view.`}
      </p>
    </div>
  );
}
