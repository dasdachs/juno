import { createContext, useCallback, useContext, type ReactNode } from 'react';
import type { SettingsService, VaultService } from '../services/types';
import { createFilledVault } from './createFilledVault';
import { useHiddenLock } from './useHiddenLock';
import { useIdleLock } from './useIdleLock';
import { useVaultStatus } from './useVaultStatus';

export interface VaultContextType {
  isLoading: boolean;
  hasVault: boolean;
  isVaultUnlocked: boolean;
  unlock: (password: string) => Promise<boolean>;
  lock: () => void;
  /** `fill` runs before the vault opens; if it fails, no vault is left behind. */
  createNewVault: (password: string, fill?: () => Promise<unknown>) => Promise<void>;
  changePassword: (current: string, newPassword: string) => Promise<boolean>;
}

const VaultContext = createContext<VaultContextType | null>(null);

interface VaultProviderProps {
  vault: VaultService;
  settings: SettingsService;
  children: ReactNode;
}

export function VaultProvider({ vault, settings, children }: VaultProviderProps) {
  const { setHasVault, setIsVaultUnlocked, lockNow, ...status } = useVaultStatus(vault);
  const cancelIdleLock = useIdleLock(status.isVaultUnlocked, settings, lockNow);
  const cancelHiddenLock = useHiddenLock(status.isVaultUnlocked, vault, settings, lockNow);

  const unlock = useCallback(async (password: string) => {
    const success = await vault.unlock(password);
    if (success) setIsVaultUnlocked(true);
    return success;
  }, [vault, setIsVaultUnlocked]);

  const lock = useCallback(() => {
    lockNow();
    cancelIdleLock();
    cancelHiddenLock();
  }, [lockNow, cancelIdleLock, cancelHiddenLock]);

  const createNewVault = useCallback(async (password: string, fill?: () => Promise<unknown>) => {
    await createFilledVault(vault, password, fill);
    setHasVault(true);
    setIsVaultUnlocked(true);
  }, [vault, setHasVault, setIsVaultUnlocked]);

  const changePassword = useCallback(
    (current: string, newPassword: string) => vault.changePassword(current, newPassword),
    [vault]
  );

  const value = { ...status, unlock, lock, createNewVault, changePassword };
  return <VaultContext.Provider value={value}>{children}</VaultContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useVault(): VaultContextType {
  const context = useContext(VaultContext);
  if (!context) {
    throw new Error('useVault must be used within a VaultProvider');
  }
  return context;
}
