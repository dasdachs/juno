import { useEffect, useRef, useState } from 'react';
import { openCamera } from '../../lib/transfer/camera';
import { readCode } from '../../lib/transfer/readCode';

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

    const scan = () => {
      const text = videoRef.current && readCode(videoRef.current, canvas);
      if (text) onText(text);
      timer = setTimeout(scan, SCAN_PAUSE);
    };

    const start = async () => {
      try {
        stream = await openCamera();
        const video = videoRef.current;
        if (isStopped || !video) return stop();
        video.srcObject = stream;
        await video.play();
        if (!isStopped) scan();
      } catch (err) {
        stop();
        if (!isStopped) setError(err instanceof Error ? err.message : 'The camera could not be started');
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
