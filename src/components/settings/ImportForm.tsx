import { useTranslation } from 'react-i18next';
import { Icon } from '../ui';
import { BackupFilePicker } from './BackupFilePicker';
import { BackupInfo } from './BackupInfo';
import { ImportStrategyPicker } from './ImportStrategyPicker';
import { PasswordRevealField } from './PasswordRevealField';
import type { ImportDataState } from './useImportData';

export function ImportForm({ form }: { form: ImportDataState }) {
  const { t } = useTranslation();
  const { manifest, error } = form;

  return (
    <div className="stack">
      <p className="supporting">{t('data.import.description')}</p>

      <BackupFilePicker fileName={form.fileName} onChange={form.handleFileSelect} />

      {manifest && <BackupInfo manifest={manifest} />}

      {manifest && (
        <PasswordRevealField
          label={t('data.backup.password')}
          placeholder={t('data.backup.passwordPlaceholder')}
          value={form.password}
          onChange={form.setPassword}
          show={form.showPassword}
          onToggle={() => form.setShowPassword(!form.showPassword)}
        />
      )}

      {manifest && <ImportStrategyPicker strategy={form.strategy} onChange={form.setStrategy} />}

      {error && (
        <div role="alert" className="row small-text error-text">
          <Icon name="error" size="small" />
          {error}
        </div>
      )}
    </div>
  );
}
