import { useEffect, useState, type FormEvent } from 'react';
import { t } from 'i18next';
import { useServices } from '../../services/ServicesContext';

/** Turning biometric unlock on (password, then the device's prompt) and off. */
export function useBiometricSetting() {
  const { biometrics } = useServices();
  const [isAvailable, setIsAvailable] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [step, setStep] = useState<'closed' | 'password' | 'confirm'>('closed');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    biometrics.isAvailable().then(setIsAvailable, () => setIsAvailable(false));
    biometrics.isEnabled().then(setIsEnabled, () => setIsEnabled(false));
  }, [biometrics]);

  const run = async (action: () => Promise<void>) => {
    setError('');
    setIsBusy(true);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('settings.biometrics.failed'));
    } finally {
      setIsBusy(false);
    }
  };

  const close = () => {
    setStep('closed');
    setPassword('');
    setError('');
  };

  const handleToggle = () => {
    if (!isEnabled) return setStep('password');
    void run(async () => {
      await biometrics.disable();
      setIsEnabled(false);
    });
  };

  const handlePassword = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const correct = await biometrics.checkPassword(password);
      setPassword('');
      if (correct) setStep('confirm');
      else setError(t('password.incorrect'));
    });
  };

  // Its own tap: browsers only show the prompt right after one, and checking
  // the password takes too long to count
  const handleConfirm = () =>
    run(async () => {
      if (!(await biometrics.enable())) return setError(t('settings.biometrics.cancelled'));
      setIsEnabled(true);
      close();
    });

  return {
    isAvailable, isEnabled, step, password, setPassword, error, isBusy,
    close, handleToggle, handlePassword, handleConfirm,
  };
}

export type BiometricSettingState = ReturnType<typeof useBiometricSetting>;
