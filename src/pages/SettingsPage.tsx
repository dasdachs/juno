import { useVault } from '../contexts/VaultContext';
import { AboutCard } from '../components/settings/AboutCard';
import { DataSection } from '../components/settings/DataSection';
import { PreferencesSection } from '../components/settings/PreferencesSection';
import { ProfileLinkCard } from '../components/settings/ProfileLinkCard';
import { SecuritySection } from '../components/settings/SecuritySection';
import { Button } from '../components/ui';

export function SettingsPage() {
  const { lock } = useVault();

  return (
    <div className="page-container settings-page">
      <h1 className="h5">Settings</h1>

      <ProfileLinkCard />
      <SecuritySection />
      <PreferencesSection />

      {/* SyncSettings stays off this page until pulling a sync file works. */}
      <DataSection />
      <AboutCard />

      <Button variant="tonal" icon="lock" fullWidth onClick={lock}>
        Lock App
      </Button>
    </div>
  );
}
