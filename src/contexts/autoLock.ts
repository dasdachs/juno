import { readLockLimits, STRICT, type LockServices } from './lockLimits';

const ACTIVITY_EVENTS = ['mousemove', 'keydown', 'click', 'touchstart'] as const;

/**
 * Locks after a time without input, after a time hidden, and at once when the
 * page is being put away; never while the user chose to stay unlocked. Returns a function that stops watching.
 *
 * Phones suspend timers in the background, so the clock decides: the deadline
 * is checked again on return, before anything counts as activity.
 */
export function startAutoLock(services: LockServices, lock: () => void) {
  let limits = STRICT;
  let lastActivity = Date.now();
  let hiddenAt = document.hidden ? Date.now() : null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  const lockNow = () => {
    stop();
    lock();
  };

  const check = () => {
    clearTimeout(timer);
    if (stopped) return;
    const idleEnd = lastActivity + limits.sessionTimeout;
    const hiddenEnd =
      hiddenAt !== null && limits.autoLockOnHidden ? hiddenAt + limits.autoLockGracePeriod : Infinity;
    const remaining = Math.min(idleEnd, hiddenEnd) - Date.now();
    if (remaining <= 0) lockNow();
    else if (remaining < Infinity) timer = setTimeout(check, remaining);
  };

  const handleActivity = () => {
    check();
    lastActivity = Date.now();
    check();
  };
  const handleVisibility = () => {
    check();
    hiddenAt = document.hidden ? Date.now() : null;
    check();
  };
  // Synchronous: a page being frozen may never get to run an async callback
  const handlePageHide = () => {
    if (limits.autoLockOnHidden) lockNow();
  };

  const readSettings = async () => {
    limits = await readLockLimits(services);
    check();
  };
  const stopSettings = services.vault.onEvent((event) => {
    if (event === 'settings') void readSettings();
  });

  function stop() {
    stopped = true;
    clearTimeout(timer);
    stopSettings();
    ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, handleActivity));
    document.removeEventListener('visibilitychange', handleVisibility);
    window.removeEventListener('pagehide', handlePageHide);
  }

  ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, handleActivity));
  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('pagehide', handlePageHide);
  check();
  void readSettings();
  return stop;
}
