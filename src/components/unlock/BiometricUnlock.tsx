import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useVault } from '../../contexts/VaultContext';
import { useServices } from '../../services/ServicesContext';
import { Button, Notice } from '../ui';

/** Shown above the password form once biometric unlock is turned on. */
export function BiometricUnlock() {
  const { t } = useTranslation();
  const { biometrics } = useServices();
  const { unlockWith } = useVault();
  const [isEnabled, setIsEnabled] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    biometrics.isEnabled().then(setIsEnabled, () => setIsEnabled(false));
  }, [biometrics]);

  const handleUnlock = async () => {
    setIsAsking(true);
    setFailed(false);
    const opened = await unlockWith(biometrics.unlock).catch(() => false);
    setFailed(!opened);
    setIsAsking(false);
  };

  if (!isEnabled) return null;

  return (
    <div className="stack">
      <Button icon="fingerprint" fullWidth disabled={isAsking} onClick={handleUnlock}>
        {t('settings.biometrics.title')}
      </Button>
      {failed && <Notice tone="error">{t('unlock.biometricFailed')}</Notice>}
    </div>
  );
}
