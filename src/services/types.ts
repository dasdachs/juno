// What the UI may ask of the app. Components and hooks depend on these
// interfaces only; main.tsx picks the implementations.

import type { ExportManifest } from '../lib/exportImport';
import type { VaultPayload } from '../lib/payloadValidation';
import type { TransferSender } from '../lib/transfer/frames';
import type { AppSettings, CycleData, HealthRecord, UserProfile } from '../lib/types';
import type { VaultEvent } from '../vault';

export type Unsubscribe = () => void;
export type NewRecord = Omit<HealthRecord, 'id' | 'createdAt' | 'updatedAt'>;
export type RestoreStrategy = 'replace' | 'merge';

export interface VaultService {
  init(): Promise<void>;
  exists(): Promise<boolean>;
  isUnlocked(): boolean;
  create(password: string): Promise<void>;
  /** Undo a creation that could not be completed. */
  discard(): Promise<void>;
  unlock(password: string): Promise<boolean>;
  lock(): void;
  changePassword(current: string, next: string): Promise<boolean>;
  /** Erase everything stored on this device. */
  erase(): Promise<void>;
  onEvent(listener: (event: VaultEvent) => void): Unsubscribe;
}

/** Unlocking with the device's fingerprint, face or screen lock. */
export interface BiometricsService {
  isAvailable(): Promise<boolean>;
  /** False again after a password change, which retires the old key. */
  isEnabled(): Promise<boolean>;
  /** To be asked before `enable`: an unattended open vault is not enough. */
  checkPassword(password: string): Promise<boolean>;
  /** False if the user dismissed the prompt. Throws BiometricsUnsupported. */
  enable(): Promise<boolean>;
  disable(): Promise<void>;
  unlock(): Promise<boolean>;
}

export interface SettingsService {
  get(): Promise<AppSettings>;
  update(changes: Partial<AppSettings>): Promise<void>;
}

/** Calls `onData` with the current value and again after every change. */
export type Observe<T> = (onData: (data: T) => void, onError: (error: unknown) => void) => Unsubscribe;

export interface RecordsService {
  /** Readable, undeleted records, most recently edited first. Empty while locked. */
  observe: Observe<HealthRecord[]>;
  /** All or nothing. Throws PeriodDayConflict if a day already has a period. */
  add(records: NewRecord[]): Promise<HealthRecord[]>;
  update(id: string, changes: Partial<HealthRecord>): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface CyclesService {
  /** Readable, undeleted cycles, oldest first. Empty while locked. */
  observe: Observe<CycleData[]>;
  /** Throws PeriodStartConflict if the date cannot be used. */
  moveStart(id: string, date: number): Promise<void>;
  removeStart(id: string): Promise<void>;
}

export interface ProfileService {
  /** Null while locked or before setup. Throws if a stored profile cannot be read. */
  get(): Promise<UserProfile | null>;
  /** With `lastPeriodStart`, the profile and that first cycle are saved together. */
  save(profile: UserProfile, lastPeriodStart?: number): Promise<void>;
}

export interface BackupService {
  /** `unreadable` counts damaged rows left out of the file. */
  create(password: string): Promise<{ file: Blob; unreadable: number }>;
  readManifest(content: string): ExportManifest;
  /** Decrypt and check a backup. Needs no vault and changes nothing. */
  open(content: string, password: string): Promise<VaultPayload>;
  restore(
    payload: VaultPayload,
    strategy: RestoreStrategy
  ): Promise<{ recordsImported: number; cyclesImported: number; profileImported: boolean }>;
}

export interface TransferService {
  /** Checks the vault password first. `unreadable` counts damaged rows left out. */
  prepare(password: string): Promise<{ sender: TransferSender; unreadable: number }>;
  open(data: Uint8Array, password: string): Promise<VaultPayload>;
}

export interface SyncService {
  push(passphrase: string): Promise<{ unreadable: number }>;
  /** Check that a file is a sync file. Merging it is not offered yet. */
  checkFile(content: string): Promise<void>;
}

export interface Services {
  vault: VaultService;
  biometrics: BiometricsService;
  settings: SettingsService;
  records: RecordsService;
  cycles: CyclesService;
  profile: ProfileService;
  backup: BackupService;
  transfer: TransferService;
  sync: SyncService;
}
