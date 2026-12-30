import {
  changePassword,
  clearAllData,
  createVault,
  discardVaultKey,
  hasExistingVault,
  initCrypto,
  isUnlocked,
  lock,
  onVaultEvent,
  unlock,
} from '../../vault';
import type { VaultService } from '../types';
import { stayUnlockedService } from './stayUnlockedService';

export const vaultService: VaultService = {
  init: initCrypto,
  exists: hasExistingVault,
  isUnlocked,
  create: createVault,
  discard: discardVaultKey,
  unlock,
  lock,
  changePassword: async (current, next) =>
    changePassword(current, next, { keepOpen: await stayUnlockedService.isActive() }),
  erase: clearAllData,
  onEvent: onVaultEvent,
};
