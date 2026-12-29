import { backupService } from './encrypted/backupService';
import { cyclesService } from './encrypted/cyclesService';
import { profileService } from './encrypted/profileService';
import { recordsService } from './encrypted/recordsService';
import { settingsService } from './encrypted/settingsService';
import { syncService } from './encrypted/syncService';
import { transferService } from './encrypted/transferService';
import { vaultService } from './encrypted/vaultService';
import type { Services } from './types';

export function createServices(): Services {
  return {
    vault: vaultService,
    settings: settingsService,
    records: recordsService,
    cycles: cyclesService,
    profile: profileService,
    backup: backupService,
    transfer: transferService,
    sync: syncService,
  };
}
