import { FileSyncAdapter } from '../../lib/sync/adapters/FileSyncAdapter';
import { SyncEngine } from '../../lib/sync/SyncEngine';
import type { SyncService } from '../types';

export const syncService: SyncService = {
  push: (passphrase) => new SyncEngine(new FileSyncAdapter()).push(passphrase),
  async checkFile(content) {
    await new FileSyncAdapter().importSyncFile(content);
  },
};
