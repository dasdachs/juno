import { useEffect, useState } from 'react';
import { useWakeLock } from '../../hooks/useWakeLock';
import { Button, Notice } from '../ui';
import { QrCode } from './QrCode';
import type { Transfer } from './useAddDevice';

const FRAME_TIME = 125;
const REDUCED_MOTION_FRAME_TIME = 400;

/** Step 3: an endless stream of codes. This side cannot know when it is done. */
export function SendStep({ transfer, onDone }: { transfer: Transfer; onDone: () => void }) {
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
        Point the new device's camera at this flickering code until it says "Data received".
      </p>
      <QrCode text={sender.frame(seq)} label="Moving code with your encrypted data" />
      {unreadable > 0 && (
        <Notice tone="warning">
          {unreadable} damaged entries could not be read and are left out.
        </Notice>
      )}
      <p className="supporting">
        This is a one-time copy. Later changes stay on the device where you make them.
      </p>
      <div className="button-row">
        <Button onClick={onDone}>Done</Button>
      </div>
    </div>
  );
}
