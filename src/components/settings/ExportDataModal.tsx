import { useTranslation } from 'react-i18next';
import { Button, Dialog, TextField } from '../ui';
import { PasswordRevealField } from './PasswordRevealField';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';
import { useExportData } from './useExportData';

interface ExportDataModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ExportDataModal({ isOpen, onClose }: ExportDataModalProps) {
  const { t } = useTranslation();
  const form = useExportData(onClose);
  const { password, confirmPassword, showPassword, error, isExporting } = form;

  if (!isOpen) return null;

  const actions = (
    <>
      <Button variant="text" onClick={onClose} disabled={isExporting}>
        {t('common.cancel')}
      </Button>
      <Button
        icon={isExporting ? undefined : 'download'}
        onClick={form.handleExport}
        disabled={isExporting || !password || !confirmPassword}
      >
        {isExporting ? t('data.export.submitting') : t('data.export.submit')}
      </Button>
    </>
  );

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title={t('data.export.title')} actions={actions}>
      <div className="stack">
        <p className="supporting">
          {t('data.export.description')}
        </p>
        <PasswordRevealField
          label={t('data.backup.password')}
          placeholder={t('data.export.passwordPlaceholder')}
          value={password}
          onChange={form.setPassword}
          show={showPassword}
          onToggle={() => form.setShowPassword(!showPassword)}
        />
        <PasswordStrengthMeter password={password} />
        <TextField
          type={showPassword ? 'text' : 'password'}
          label={t('password.confirm')}
          value={confirmPassword}
          onChange={form.setConfirmPassword}
          placeholder={t('data.export.confirmPlaceholder')}
        />
        {error && <p className="small-text error-text">{error}</p>}
      </div>
    </Dialog>
  );
}
