import { useState } from 'react';
import { AddDeviceModal } from '../devices/AddDeviceModal';
import { Card, List, ListItem } from '../ui';
import { DeleteAllData } from './DeleteAllData';
import { ExportDataModal } from './ExportDataModal';
import { ImportDataModal } from './ImportDataModal';

export function DataSection() {
  const [showAddDevice, setShowAddDevice] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  return (
    <section>
      <h2 className="section-title">Data</h2>
      <Card variant="outlined" className="settings-card">
        <List>
          <ListItem
            icon="qr_code_2"
            headline="Add a device"
            supporting="Copy your data to a new phone or computer"
            onClick={() => setShowAddDevice(true)}
          />
          <ListItem
            icon="download"
            headline="Export Data"
            supporting="Create encrypted backup"
            onClick={() => setShowExportModal(true)}
          />
          <ListItem
            icon="upload"
            headline="Import Data"
            supporting="Restore from backup"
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
