import { useTranslation } from 'react-i18next';
import { Dialog } from '../ui';
import { ConfirmPasswordStep } from './ConfirmPasswordStep';
import { OpenJunoStep } from './OpenJunoStep';
import { SendStep } from './SendStep';
import { useAddDevice } from './useAddDevice';

/** Copies this vault to a new device by showing codes for its camera. */
export function AddDeviceModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const form = useAddDevice();

  return (
    <Dialog isOpen onClose={onClose} title={t('data.addDevice')}>
      {form.step === 'open' && <OpenJunoStep onCancel={onClose} onNext={form.askPassword} />}
      {form.step === 'password' && <ConfirmPasswordStep form={form} onCancel={onClose} />}
      {form.step === 'send' && form.transfer && <SendStep transfer={form.transfer} onDone={onClose} />}
    </Dialog>
  );
}
