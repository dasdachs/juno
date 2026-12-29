import { useState, type FormEvent } from 'react';
import { prepareTransfer } from '../../lib/transfer/deviceTransfer';

export type Transfer = Awaited<ReturnType<typeof prepareTransfer>>;

/** Steps on the device that already has data: open Juno there, confirm, send. */
export function useAddDevice() {
  const [step, setStep] = useState<'open' | 'password' | 'send'>('open');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isPreparing, setIsPreparing] = useState(false);
  const [transfer, setTransfer] = useState<Transfer | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsPreparing(true);
    try {
      setTransfer(await prepareTransfer(password));
      setPassword('');
      setStep('send');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your data could not be prepared');
    } finally {
      setIsPreparing(false);
    }
  };

  return {
    step, askPassword: () => setStep('password'),
    password, setPassword, showPassword, setShowPassword,
    error, isPreparing, onSubmit, transfer,
  };
}

export type AddDeviceForm = ReturnType<typeof useAddDevice>;
