import { createContext, useCallback, useContext, useEffect, type ReactNode } from 'react';
import { startAutoLock } from './autoLock';
import { createFilledVault } from './createFilledVault';
import type { LockServices } from './lockLimits';
import { useVaultStatus } from './useVaultStatus';

export interface VaultContextType {
  isLoading: boolean;
  hasVault: boolean;
  isVaultUnlocked: boolean;
  unlock: (password: string) => Promise<boolean>;
  /** Unlock by other means than the password; `open` says whether it worked. */
  unlockWith: (open: () => Promise<boolean>) => Promise<boolean>;
  /** Rejects if Juno is locked now but may open without a password next time. */
  lock: () => Promise<void>;
  /** `fill` runs before the vault opens; if it fails, no vault is left behind. */
  createNewVault: (password: string, fill?: () => Promise<unknown>) => Promise<void>;
  changePassword: (current: string, newPassword: string) => Promise<boolean>;
}

const VaultContext = createContext<VaultContextType | null>(null);

interface VaultProviderProps extends LockServices {
  children: ReactNode;
}

export function VaultProvider({ vault, settings, stayUnlocked, children }: VaultProviderProps) {
  const { setHasVault, setIsVaultUnlocked, lockNow, ...status } = useVaultStatus(vault, stayUnlocked);
  const { isVaultUnlocked } = status;

  useEffect(() => {
    if (isVaultUnlocked) return startAutoLock({ vault, settings, stayUnlocked }, lockNow);
  }, [isVaultUnlocked, vault, settings, stayUnlocked, lockNow]);

  const unlockWith = useCallback(async (open: () => Promise<boolean>) => {
    const success = await open();
    if (success) setIsVaultUnlocked(true);
    return success;
  }, [setIsVaultUnlocked]);

  const unlock = useCallback(
    (password: string) => unlockWith(() => vault.unlock(password)),
    [vault, unlockWith]
  );

  const createNewVault = useCallback(async (password: string, fill?: () => Promise<unknown>) => {
    await createFilledVault(vault, password, fill);
    setHasVault(true);
    setIsVaultUnlocked(true);
  }, [vault, setHasVault, setIsVaultUnlocked]);

  const changePassword = useCallback(
    (current: string, newPassword: string) => vault.changePassword(current, newPassword),
    [vault]
  );

  const value = { ...status, unlock, unlockWith, createNewVault, changePassword };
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
