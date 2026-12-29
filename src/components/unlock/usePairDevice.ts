import { useCallback, useState, type FormEvent } from 'react';
import { useVault } from '../../contexts/VaultContext';
import { useToast } from '../../contexts/ToastContext';
import { useServices } from '../../services/ServicesContext';
import { TransferReceiver } from '../../lib/transfer/frames';

/** Collects scanned codes, then creates this device's vault from what they held. */
export function usePairDevice() {
  const { createNewVault } = useVault();
  const { transfer, backup } = useServices();
  const { showToast } = useToast();
  const [receiver] = useState(() => new TransferReceiver());
  const [data, setData] = useState<Uint8Array | null>(null);
  const [progress, setProgress] = useState(0);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const onText = useCallback((text: string) => {
    const complete = receiver.add(text);
    setProgress(receiver.progress);
    if (complete) setData(complete);
  }, [receiver]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setError('');
    setIsLoading(true);
    try {
      // Open first: a wrong password must not leave an empty vault.
      const payload = await transfer.open(data, password);
      await createNewVault(password, () => backup.restore(payload, 'replace'));
      showToast('This device is ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'This device could not be set up');
    } finally {
      setIsLoading(false);
    }
  };

  return {
    onText, progress, hasData: data !== null,
    password, setPassword, showPassword, setShowPassword,
    error, isLoading, onSubmit,
  };
}

export type Pairing = ReturnType<typeof usePairDevice>;
