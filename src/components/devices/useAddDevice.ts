import { useState, type FormEvent } from 'react';
import { t } from 'i18next';
import { useServices } from '../../services/ServicesContext';
import type { TransferService } from '../../services/types';

export type Transfer = Awaited<ReturnType<TransferService['prepare']>>;

/** Steps on the device that already has data: open Juno there, confirm, send. */
export function useAddDevice() {
  const { transfer: transfers } = useServices();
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
      setTransfer(await transfers.prepare(password));
      setPassword('');
      setStep('send');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('devices.prepareFailed'));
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
