import { exportData, importPayload, openBackup, parseManifest } from '../../lib/exportImport';
import type { BackupService } from '../types';

export const backupService: BackupService = {
  async create(password) {
    let unreadable = 0;
    const file = await exportData(password, (count) => {
      unreadable = count;
    });
    return { file, unreadable };
  },
  readManifest: parseManifest,
  open: openBackup,
  restore: importPayload,
};
