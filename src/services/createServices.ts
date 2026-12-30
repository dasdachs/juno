import { backupService } from './encrypted/backupService';
import { biometricsService } from './encrypted/biometricsService';
import { cyclesService } from './encrypted/cyclesService';
import { profileService } from './encrypted/profileService';
import { recordsService } from './encrypted/recordsService';
import { settingsService } from './encrypted/settingsService';
import { syncService } from './encrypted/syncService';
import { stayUnlockedService } from './encrypted/stayUnlockedService';
import { transferService } from './encrypted/transferService';
import { vaultService } from './encrypted/vaultService';
import { createInstallService } from './installService';
import type { Services } from './types';

export function createServices(): Services {
  return {
    vault: vaultService,
    biometrics: biometricsService,
    stayUnlocked: stayUnlockedService,
    install: createInstallService(),
    settings: settingsService,
    records: recordsService,
    cycles: cyclesService,
    profile: profileService,
    backup: backupService,
    transfer: transferService,
    sync: syncService,
  };
}
