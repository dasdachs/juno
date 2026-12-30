// Public API of the encrypted vault. The rest of the app imports from here and
// nowhere deeper, and never uses libsodium or Dexie directly (enforced in
// eslint.config.js).

export { liveQuery } from 'dexie';

export {
  db,
  clearAllData,
  discardVaultKey,
  getSettings,
  hasExistingVault,
  updateSettings,
} from './db';

export { announceLocked, onVaultEvent, type VaultEvent } from './events';

export {
  fromUtf8,
  generateId,
  initCrypto,
  openBytesWithPassword,
  openWithPassword,
  sealBytesWithPassword,
  sealWithPassword,
  utf8,
  type PasswordSealed,
  type PasswordSealedBytes,
} from './primitives';

export {
  addDeviceKey,
  changePassword,
  createVault,
  decryptCycleData,
  decryptRecord,
  decryptUserProfile,
  encryptCycleData,
  encryptRecord,
  encryptUserProfile,
  forgetOpenKey,
  getDeviceKeyRequest,
  isUnlocked,
  isVaultKeyCurrent,
  keepOpenKey,
  lock,
  openWithKeptKey,
  removeDeviceKey,
  unlock,
  unlockWithDeviceKey,
  verifyPassword,
} from './session';

export {
  scrubCycleIfDeleted,
  scrubIfDeleted,
  toCycleTombstone,
  toTombstone,
} from './tombstones';
