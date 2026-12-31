import type { FormEvent } from 'react';
import { t } from 'i18next';
import type { Lockout } from './useLockout';
import type { PasswordFields } from './usePasswordFields';

export function createUnlockHandler(
  fields: PasswordFields,
  lockout: Lockout,
  unlock: (password: string) => Promise<boolean>
) {
  const { password, setPassword, setError, setIsLoading } = fields;

  return async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    // Check lockout
    if (lockout.isLockedOut()) {
      setError(t('unlock.tooManyAttempts', { seconds: lockout.lockoutRemaining }));
      return;
    }

    setIsLoading(true);
    const passwordValue = password;
    setPassword(''); // Clear password immediately

    try {
      const success = await unlock(passwordValue);
      if (success) {
        lockout.recordSuccess();
      } else {
        lockout.recordFailure();
        setError(t('password.incorrect'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('unlock.unlockFailed'));
    } finally {
      setIsLoading(false);
    }
  };
}
