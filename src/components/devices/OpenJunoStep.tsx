import { Trans, useTranslation } from 'react-i18next';
import { Button } from '../ui';
import { QrCode } from './QrCode';

/** Step 1: get Juno running on the new device. Holds nothing private. */
export function OpenJunoStep({ onCancel, onNext }: { onCancel: () => void; onNext: () => void }) {
  const { t } = useTranslation();
  const address = window.location.origin;

  return (
    <div className="stack">
      <p className="supporting">
        <Trans
          i18nKey="devices.scanToOpen"
          values={{ address }}
          components={{ address: <span className="bold" /> }}
        />
      </p>
      <QrCode text={address} label={t('devices.addressCode')} />
      <ul className="supporting device-steps">
        <li>{t('devices.iosHint')}</li>
        <li>{t('devices.chooseSetup')}</li>
      </ul>
      <div className="button-row">
        <Button variant="text" onClick={onCancel}>{t('common.cancel')}</Button>
        <Button onClick={onNext}>{t('common.next')}</Button>
      </div>
    </div>
  );
}
