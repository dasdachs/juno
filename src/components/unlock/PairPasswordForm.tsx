import { useTranslation } from 'react-i18next';
import { PasswordRevealField } from '../settings/PasswordRevealField';
import { Button, Notice } from '../ui';
import { BusyLabel } from './BusyLabel';
import type { Pairing } from './usePairDevice';

/** Everything has arrived; the other device's password opens it. */
export function PairPasswordForm({ pairing }: { pairing: Pairing }) {
  const { t } = useTranslation();
  const { password, isLoading, error } = pairing;

  return (
    <form onSubmit={pairing.onSubmit} className="stack">
      <Notice tone="success" title={t('pair.dataReceived')}>
        {t('pair.passwordHint')}
      </Notice>
      <PasswordRevealField
        label={t('password.label')}
        placeholder={t('pair.passwordPlaceholder')}
        value={password}
        onChange={pairing.setPassword}
        show={pairing.showPassword}
        onToggle={() => pairing.setShowPassword(!pairing.showPassword)}
        autoFocus
      />
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" disabled={!password || isLoading} fullWidth>
        {isLoading ? <BusyLabel>{t('pair.submitting')}</BusyLabel> : t('pair.submit')}
      </Button>
    </form>
  );
}
