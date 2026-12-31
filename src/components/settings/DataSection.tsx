import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AddDeviceModal } from '../devices/AddDeviceModal';
import { Card, List, ListItem } from '../ui';
import { DeleteAllData } from './DeleteAllData';
import { ExportDataModal } from './ExportDataModal';
import { ImportDataModal } from './ImportDataModal';

export function DataSection() {
  const { t } = useTranslation();
  const [showAddDevice, setShowAddDevice] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  return (
    <section>
      <h2 className="section-title">{t('data.title')}</h2>
      <Card variant="outlined" className="settings-card">
        <List>
          <ListItem
            icon="qr_code_2"
            headline={t('data.addDevice')}
            supporting={t('data.addDeviceHint')}
            onClick={() => setShowAddDevice(true)}
          />
          <ListItem
            icon="download"
            headline={t('data.export.title')}
            supporting={t('data.export.hint')}
            onClick={() => setShowExportModal(true)}
          />
          <ListItem
            icon="upload"
            headline={t('data.import.title')}
            supporting={t('data.import.hint')}
            onClick={() => setShowImportModal(true)}
          />
        </List>
        <hr />
        <DeleteAllData />
      </Card>

      {showAddDevice && <AddDeviceModal onClose={() => setShowAddDevice(false)} />}
      <ExportDataModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
      />
      <ImportDataModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onSuccess={() => window.location.reload()}
      />
    </section>
  );
}
