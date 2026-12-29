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

export const vaultService: VaultService = {
  init: initCrypto,
  exists: hasExistingVault,
  isUnlocked,
  create: createVault,
  discard: discardVaultKey,
  unlock,
  lock,
  changePassword,
  erase: clearAllData,
  onEvent: onVaultEvent,
};
