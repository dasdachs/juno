import { useEffect } from 'react';

/** Keeps the screen on while mounted, where the browser supports it. */
export function useWakeLock() {
  useEffect(() => {
    let isReleased = false;
    let lock: WakeLockSentinel | undefined;

    const acquire = async () => {
      if (document.hidden) return;
      try {
        lock = await navigator.wakeLock?.request('screen');
        if (isReleased) void lock?.release();
      } catch {
        // Low battery or not allowed: the screen may dim as usual
      }
    };

    void acquire();
    // The browser drops the lock whenever the page is hidden
    document.addEventListener('visibilitychange', acquire);
    return () => {
      isReleased = true;
      document.removeEventListener('visibilitychange', acquire);
      void lock?.release().catch(() => {});
    };
  }, []);
}
