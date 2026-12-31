import { useTranslation } from 'react-i18next';
import { AboutCard } from '../components/settings/AboutCard';
import { DataSection } from '../components/settings/DataSection';
import { PreferencesSection } from '../components/settings/PreferencesSection';
import { ProfileLinkCard } from '../components/settings/ProfileLinkCard';
import { SecuritySection } from '../components/settings/SecuritySection';
import { Button } from '../components/ui';
import { useLockApp } from '../hooks/useLockApp';

export function SettingsPage() {
  const { t } = useTranslation();
  const lockApp = useLockApp();

  return (
    <div className="page-container settings-page">
      <h1 className="h5">{t('settings.title')}</h1>

      <ProfileLinkCard />
      <SecuritySection />
      <PreferencesSection />

      {/* SyncSettings stays off this page until pulling a sync file works. */}
      <DataSection />
      <AboutCard />

      <Button variant="tonal" icon="lock" fullWidth onClick={lockApp}>
        {t('common.lockApp')}
      </Button>
    </div>
  );
}
