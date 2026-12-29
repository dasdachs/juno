import { useEffect, useState } from 'react';
import { useVault } from '../../contexts/VaultContext';
import { useServices } from '../../services/ServicesContext';
import { Button, Notice } from '../ui';

/** Shown above the password form once biometric unlock is turned on. */
export function BiometricUnlock() {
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
        Unlock with fingerprint or face
      </Button>
      {failed && <Notice tone="error">That did not work. Try again or use your password.</Notice>}
    </div>
  );
}
