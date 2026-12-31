import { useTranslation } from 'react-i18next';
import { useDateFormat } from '../../contexts/DateFormatContext';
import type { ExportManifest } from '../../lib/exportImport';
import { Card } from '../ui';

export function BackupInfo({ manifest }: { manifest: ExportManifest }) {
  const { t } = useTranslation();
  const { formatShort } = useDateFormat();

  return (
    <Card>
      <p className="headline bold">{t('data.backup.info')}</p>
      <ul className="supporting plain-list">
        <li>
          {t('data.backup.exported', { date: formatShort(manifest.exportedAt) })}
        </li>
        {manifest.recordCount !== undefined && (
          <li>{t('data.backup.records', { number: manifest.recordCount })}</li>
        )}
        {manifest.cycleCount !== undefined && (
          <li>{t('data.backup.cycles', { number: manifest.cycleCount })}</li>
        )}
      </ul>
    </Card>
  );
}
