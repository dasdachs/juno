import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { logger } from '../lib/logger';

const CHECK_INTERVAL = 60 * 60 * 1000;

/**
 * Registers the service worker and reports when a new version is waiting.
 * Nothing changes under the user until `applyUpdate` is called; the page then
 * reloads, which drops drafts and may lock the vault.
 */
export function usePWAUpdate() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>();
  const [isUpdating, setIsUpdating] = useState(false);
  const {
    needRefresh: [isUpdateAvailable, setIsUpdateAvailable],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_url, registered) => setRegistration(registered),
    onRegisterError: (error) => logger.error('Service worker registration failed:', error),
  });

  useEffect(() => {
    if (!registration) return;

    // Offline or mid-deploy: the next check tries again
    const check = () => void registration.update().catch(() => {});
    // An installed app is resumed far more often than it is loaded
    const checkOnReturn = () => {
      if (!document.hidden) check();
    };

    const timer = setInterval(check, CHECK_INTERVAL);
    document.addEventListener('visibilitychange', checkOnReturn);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', checkOnReturn);
    };
  }, [registration]);

  return {
    isUpdateAvailable,
    isUpdating,
    applyUpdate: () => {
      setIsUpdating(true);
      // Another tab may have activated it already: then only a reload is left
      if (registration && !registration.waiting) window.location.reload();
      else void updateServiceWorker();
    },
    dismiss: () => setIsUpdateAvailable(false),
  };
}
