import { logger } from './logger';

/**
 * Ask the browser never to evict this site's storage. The vault exists only
 * here, and by default a browser may clear it when space runs low.
 */
export async function requestPersistentStorage(): Promise<void> {
  try {
    if (await navigator.storage?.persisted?.()) return;
    await navigator.storage?.persist?.();
  } catch (error) {
    logger.error('Persistent storage request failed:', error);
  }
}
