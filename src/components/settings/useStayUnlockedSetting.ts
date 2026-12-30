import { useEffect, useState, type FormEvent } from 'react';
import { useServices } from '../../services/ServicesContext';

/** Turning "Stay unlocked" on (asks for the password) and off. */
export function useStayUnlockedSetting() {
  const { stayUnlocked } = useServices();
  /** Null until known. */
  const [isActive, setIsActive] = useState<boolean | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    stayUnlocked.isActive().then(setIsActive, () => setIsActive(false));
  }, [stayUnlocked]);

  const run = async (action: () => Promise<void>) => {
    setError('');
    setIsBusy(true);
    try {
      await action();
    } catch {
      setError('This could not be changed. Please try again.');
    } finally {
      setIsBusy(false);
    }
  };

  const close = () => {
    setIsAsking(false);
    setPassword('');
    setError('');
  };

  const handleToggle = () => {
    if (!isActive) return setIsAsking(true);
    void run(async () => {
      await stayUnlocked.disable();
      setIsActive(false);
    });
  };

  const handlePassword = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const isCorrect = await stayUnlocked.enable(password);
      setPassword('');
      if (!isCorrect) return setError('Incorrect password');
      setIsActive(true);
      close();
    });
  };

  return {
    isAvailable: stayUnlocked.isAvailable(),
    isActive, isAsking, password, setPassword, error, isBusy, close, handleToggle, handlePassword,
  };
}

export type StayUnlockedSettingState = ReturnType<typeof useStayUnlockedSetting>;
