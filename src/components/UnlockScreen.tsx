import { useState } from 'react';
import { useVault } from '../contexts/VaultContext';
import { Card } from './ui';
import { BiometricUnlock } from './unlock/BiometricUnlock';
import { CantUnlock } from './unlock/CantUnlock';
import { FirstRunOptions } from './unlock/FirstRunOptions';
import { PairDevice } from './unlock/PairDevice';
import { PasswordForm } from './unlock/PasswordForm';
import { RestoreBackup } from './unlock/RestoreBackup';
import { UnlockFooter } from './unlock/UnlockFooter';
import { VaultLocationNotice } from './unlock/VaultLocationNotice';
import { UnlockIntro, type SetupMode } from './unlock/UnlockIntro';

export function UnlockScreen() {
  const { hasVault } = useVault();
  const [chosenMode, setMode] = useState<SetupMode>('create');
  const mode = hasVault ? 'unlock' : chosenMode;
  const backToStart = () => setMode('create');

  return (
    <main className="centered-screen">
      <Card variant="elevated" className="onboarding-card stack">
        <UnlockIntro mode={mode} />
        <VaultLocationNotice hasVault={hasVault} />

        {mode === 'restore' && <RestoreBackup onBack={backToStart} />}
        {mode === 'pair' && <PairDevice onBack={backToStart} />}
        {mode === 'unlock' && <BiometricUnlock />}
        {(mode === 'unlock' || mode === 'create') && <PasswordForm />}
        {mode === 'unlock' && <CantUnlock />}
        {mode === 'create' && <FirstRunOptions onChoose={setMode} />}

        <UnlockFooter hasVault={hasVault} />
      </Card>
    </main>
  );
}
