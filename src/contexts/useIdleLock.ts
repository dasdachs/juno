import { useCallback, useEffect, useRef } from 'react';
import type { SettingsService } from '../services/types';

const ACTIVITY_EVENTS = ['mousemove', 'keydown', 'click', 'touchstart'] as const;

/** Locks after the session timeout passes without input. Returns a cancel function. */
export function useIdleLock(active: boolean, settings: SettingsService, lock: () => void) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const restart = useCallback(async () => {
    cancel();
    const { sessionTimeout } = await settings.get();
    timerRef.current = setTimeout(lock, sessionTimeout);
  }, [settings, lock, cancel]);

  useEffect(() => {
    if (!active) return;

    const handleActivity = () => {
      restart();
    };
    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, handleActivity));
    restart();

    return () => {
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, handleActivity));
      cancel();
    };
  }, [active, restart, cancel]);

  return cancel;
}
