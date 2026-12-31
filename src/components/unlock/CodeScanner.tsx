import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
  const { videoRef, error, retry } = useCodeScanner(onText);
  useWakeLock();
  const percent = Math.floor(progress * 100);

  if (error) {
    return (
      <>
        <Notice tone="error">{error}</Notice>
        <Button variant="tonal" fullWidth onClick={retry}>{t('common.tryAgain')}</Button>
      </>
    );
  }

  return (
    <div className="stack">
      {percent === 0 && (
        <p className="supporting">
          {t('pair.scanHint')}
        </p>
      )}
      <video ref={videoRef} className="code-scanner" muted playsInline aria-label={t('pair.cameraView')} />
      <progress className="transfer-progress" value={percent} max={100} aria-label={t('pair.dataReceived')} />
      <p className="supporting center-align">
        {percent === 0 ? t('pair.looking') : t('pair.received', { percent })}
      </p>
    </div>
  );
}
