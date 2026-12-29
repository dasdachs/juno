import { useState, useEffect } from 'react';
import { useServices } from '../../services/ServicesContext';

/** Session-timeout and lock-when-hidden settings, loaded once and saved on change. */
export function useLockSettings() {
  const { settings } = useServices();
  const [sessionTimeout, setSessionTimeout] = useState<number | null>(null);
  const [autoLockOnHidden, setAutoLockOnHidden] = useState(true);
  const [autoLockGracePeriod, setAutoLockGracePeriod] = useState(30000);

  // Load settings on mount
  useEffect(() => {
    settings.get().then((s) => {
      setSessionTimeout(s.sessionTimeout);
      setAutoLockOnHidden(s.autoLockOnHidden);
      setAutoLockGracePeriod(s.autoLockGracePeriod);
    });
  }, [settings]);

  const handleTimeoutChange = async (minutes: number) => {
    const timeout = minutes * 60 * 1000;
    setSessionTimeout(timeout);
    await settings.update({ sessionTimeout: timeout });
  };

  const handleAutoLockToggle = async () => {
    const newValue = !autoLockOnHidden;
    setAutoLockOnHidden(newValue);
    await settings.update({ autoLockOnHidden: newValue });
  };

  const handleGracePeriodChange = async (value: number) => {
    setAutoLockGracePeriod(value);
    await settings.update({ autoLockGracePeriod: value });
  };

  return {
    sessionTimeout,
    autoLockOnHidden,
    autoLockGracePeriod,
    handleTimeoutChange,
    handleAutoLockToggle,
    handleGracePeriodChange,
  };
}

export type LockSettings = ReturnType<typeof useLockSettings>;
