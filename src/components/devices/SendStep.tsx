import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWakeLock } from '../../hooks/useWakeLock';
import { Button, Notice } from '../ui';
import { QrCode } from './QrCode';
import type { Transfer } from './useAddDevice';

const FRAME_TIME = 125;
const REDUCED_MOTION_FRAME_TIME = 400;

/** Step 3: an endless stream of codes. This side cannot know when it is done. */
export function SendStep({ transfer, onDone }: { transfer: Transfer; onDone: () => void }) {
  const { t } = useTranslation();
  const { sender, unreadable } = transfer;
  const [seq, setSeq] = useState(0);
  useWakeLock();

  useEffect(() => {
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setInterval(() => setSeq((n) => n + 1), isReduced ? REDUCED_MOTION_FRAME_TIME : FRAME_TIME);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="stack">
      <p className="supporting">
        {t('devices.pointCamera')}
      </p>
      <QrCode text={sender.frame(seq)} label={t('devices.movingCode')} />
      {unreadable > 0 && (
        <Notice tone="warning">
          {t('devices.unreadable', { count: unreadable })}
        </Notice>
      )}
      <p className="supporting">
        {t('devices.oneTimeCopy')}
      </p>
      <div className="button-row">
        <Button onClick={onDone}>{t('common.done')}</Button>
      </div>
    </div>
  );
}
