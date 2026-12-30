import { Card } from '../ui';
import { AutoLockSetting } from './AutoLockSetting';
import { BiometricSetting } from './BiometricSetting';
import { ChangePasswordForm } from './ChangePasswordForm';
import { SessionTimeoutSetting } from './SessionTimeoutSetting';
import { StayUnlockedSetting } from './StayUnlockedSetting';
import { useLockSettings } from './useLockSettings';
import { useStayUnlockedSetting } from './useStayUnlockedSetting';

export function SecuritySection() {
  const settings = useLockSettings();
  const stayUnlocked = useStayUnlockedSetting();

  return (
    <section>
      <h2 className="section-title">Security</h2>
      <Card variant="outlined" className="settings-card">
        {stayUnlocked.isAvailable && <StayUnlockedSetting setting={stayUnlocked} />}
        {stayUnlocked.isActive === false && (
          <>
            {stayUnlocked.isAvailable && <hr />}
            <SessionTimeoutSetting settings={settings} />
            <hr />
            <AutoLockSetting settings={settings} />
          </>
        )}
        <BiometricSetting />
        <hr />
        <ChangePasswordForm />
      </Card>
    </section>
  );
}
