import { useEffect, useRef, useState } from 'react';
import { t } from 'i18next';
import { openCamera } from '../../lib/transfer/camera';
import { prepareReader, readCode } from '../../lib/transfer/readCode';

/** A pause between reads leaves time to draw the camera view and progress. */
const SCAN_PAUSE = 30;

/** Runs the camera while mounted and reports the text of every code it sees. */
export function useCodeScanner(onText: (text: string) => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isStopped = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout>;
    const canvas = document.createElement('canvas');

    const fail = (err: unknown) => {
      stop();
      if (!isStopped) setError(err instanceof Error ? err.message : t('errors.camera.notStarted'));
    };

    const scan = async () => {
      const text = videoRef.current && (await readCode(videoRef.current, canvas));
      if (isStopped) return;
      if (text) onText(text);
      timer = setTimeout(() => void scan().catch(fail), SCAN_PAUSE);
    };

    const start = async () => {
      const reader = prepareReader();
      reader.catch(() => {}); // reported below, once the camera is running
      try {
        stream = await openCamera();
        const video = videoRef.current;
        if (isStopped || !video) return stop();
        video.srcObject = stream;
        await video.play();
        await reader;
        if (!isStopped) await scan();
      } catch (err) {
        fail(err);
      }
    };

    const stop = () => stream?.getTracks().forEach((track) => track.stop());

    void start();
    return () => {
      isStopped = true;
      clearTimeout(timer);
      stop();
    };
  }, [onText, attempt]);

  const retry = () => {
    setError('');
    setAttempt((n) => n + 1);
  };

  return { videoRef, error, retry };
}
