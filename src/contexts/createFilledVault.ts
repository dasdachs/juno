import type { VaultService } from '../services/types';

/** Creates a vault and runs `fill`; if that fails, no vault is left behind. */
export async function createFilledVault(
  vault: VaultService,
  password: string,
  fill?: () => Promise<unknown>
): Promise<void> {
  // Another tab may have made one since this screen opened. Replacing its
  // key would make everything saved there unreadable.
  if (await vault.exists()) {
    throw new Error('This device already has a vault. Reload the page to unlock it.');
  }
  await vault.create(password);
  try {
    await fill?.();
  } catch (error) {
    vault.lock();
    await vault.discard();
    throw error;
  }
}
